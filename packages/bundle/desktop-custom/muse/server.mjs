import { createInterface } from 'node:readline'

const gateway = new URL(process.env.MUSE2API_URL || 'http://127.0.0.1:18610')
const key = process.env.MUSE2API_API_KEY?.trim()
const maxBytes = 12 * 1024 * 1024
if (gateway.protocol !== 'http:' || gateway.hostname !== '127.0.0.1' || gateway.username || gateway.password
  || gateway.pathname !== '/' || gateway.search || gateway.hash) {
  throw new Error('Muse requires a local IPv4 loopback gateway origin')
}

const text = (value) => ({ content: [{ type: 'text', text: key ? value.replaceAll(key, '[redacted]') : value }] })
const models = ['muse-spark-1.3', 'muse-spark-1.3-contributor', 'muse-spark-1.2', 'muse-chat']
const prompt = { type: 'string', minLength: 1, maxLength: 20000 }
function tool(name, description, properties, required = ['prompt']) {
  return { name, description, inputSchema: { type: 'object', properties, required, additionalProperties: false } }
}
const tools = [
  tool('chat', 'Send a one-off prompt to a Muse model.', { prompt, system_prompt: { type: 'string' }, model: { type: 'string', enum: models } }),
  tool('generate_image', 'Generate an image through the local Muse gateway.', { prompt, size: { type: 'string' }, n: { type: 'integer', minimum: 1, maximum: 4 } }),
  tool('generate_video', 'Generate a video and wait for the Muse task to finish.', { prompt, size: { type: 'string' }, duration: { type: 'integer', minimum: 1, maximum: 60 } }),
  tool('gateway_status', 'Check local Muse readiness and available model IDs.', {}, []),
]

async function get(path, body, ms = 20000, max = 1024 * 1024) {
  if (!key || key.startsWith('${')) throw new Error('Configure the MUSE2API_API_KEY credential to use Muse')
  const response = await fetch(new URL(path, gateway), {
    method: body === undefined ? 'GET' : 'POST',
    headers: { Authorization: `Bearer ${key}`, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'error',
    signal: AbortSignal.timeout(ms),
  })
  if (!response.ok) {
    await response.body?.cancel()
    throw new Error(`Muse gateway returned HTTP ${response.status}`)
  }
  const chunks = []
  let size = 0
  for await (const chunk of response.body ?? []) {
    size += chunk.byteLength
    if (size > max) throw new Error('Muse gateway response exceeded the size limit')
    chunks.push(chunk)
  }
  return { response, bytes: Buffer.concat(chunks, size) }
}

async function json(path, body, timeout) {
  const { bytes } = await get(path, body, timeout)
  return bytes.length ? JSON.parse(bytes.toString('utf8')) : {}
}

function mediaPath(value) {
  if (typeof value !== 'string' || !value) throw new Error('Muse returned no media URL')
  const url = new URL(value, gateway)
  if (url.origin !== gateway.origin || url.username || url.password || url.search || url.hash
    || !url.pathname.startsWith('/v1/media/')) throw new Error('Muse returned a media URL outside the configured gateway')
  return url.pathname
}

async function call(name, args) {
  if (name === 'gateway_status') {
    await json('/readyz')
    const result = await json('/v1/models')
    return text(JSON.stringify({ ready: true, models: models.filter(model => result?.data?.some?.(item => item?.id === model)) }))
  }
  const value = typeof args.prompt === 'string' ? args.prompt.trim() : ''
  if (!value || value.length > prompt.maxLength) throw new Error('Provide a prompt of 1 to 20000 characters')
  if (name === 'chat') {
    const model = args.model ?? models[0]
    if (!models.includes(model)) throw new Error('Unknown Muse model')
    const messages = []
    if (typeof args.system_prompt === 'string' && args.system_prompt.length <= prompt.maxLength) {
      messages.push({ role: 'system', content: args.system_prompt })
    }
    messages.push({ role: 'user', content: value })
    const result = await json('/v1/chat/completions', { model, messages, stream: false }, 210000)
    return text(String(result?.choices?.[0]?.message?.content ?? ''))
  }
  const size = typeof args.size === 'string' && args.size.length <= 32 ? args.size : undefined
  if (name === 'generate_image') {
    const n = args.n ?? 1
    if (!Number.isInteger(n) || n < 1 || n > 4) throw new Error('Choose 1 to 4 images')
    const result = await json('/v1/images/generations', { prompt: value, n, size, response_format: 'url' }, 195000)
    if (!Array.isArray(result?.data) || !result.data.length) throw new Error('Muse returned no images')
    const content = []
    let remaining = maxBytes
    for (const item of result.data.slice(0, n)) {
      const path = mediaPath(item?.url)
      const { response, bytes } = await get(path, undefined, 10000, remaining)
      remaining -= bytes.length
      const mimeType = response.headers.get('content-type')?.split(';')[0]
      if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(mimeType)) throw new Error('Muse returned unsupported image bytes')
      content.push({ type: 'image', data: bytes.toString('base64'), mimeType })
    }
    return { content }
  }
  if (name === 'generate_video') {
    const duration = args.duration ?? 5
    if (!Number.isInteger(duration) || duration < 1 || duration > 60) throw new Error('Choose a duration of 1 to 60 seconds')
    const task = await json('/v1/videos', { prompt: value, size, duration })
    if (typeof task?.id !== 'string' || !/^[\w-]{1,100}$/u.test(task.id)) throw new Error('Muse returned an invalid video task ID')
    const deadline = Date.now() + 180000
    while (Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 4000))
      const status = await json(`/v1/videos/${task.id}`, undefined, 10000)
      if (status?.status === 'succeeded') return text(new URL(mediaPath(status.result?.url), gateway).href)
      if (['failed', 'cancelled', 'interrupted'].includes(status?.status)) throw new Error(`Muse video task ${status.status}`)
    }
    return text(`Muse video task ${task.id} is still running.`)
  }
  throw new Error('Unknown Muse tool')
}

async function handle(message) {
  if (!message || message.id === undefined || message.id === null) return
  const { id, method, params } = message
  const send = (payload) => process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id, ...payload })}\n`)
  if (method === 'initialize') {
    const requested = params?.protocolVersion
    const protocolVersion = ['2024-11-05', '2025-03-26', '2025-06-18', '2025-11-25'].includes(requested) ? requested : '2025-11-25'
    send({ result: { protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'muse-mcp', version: '1.0.0' } } })
  } else if (method === 'ping') send({ result: {} })
  else if (method === 'tools/list') send({ result: { tools } })
  else if (method === 'tools/call') {
    try { send({ result: await call(params?.name, params?.arguments ?? {}) }) }
    catch (error) {
      const message = error instanceof Error ? error.message : 'Muse request failed'
      send({ result: { ...text(key ? message.replaceAll(key, '[redacted]') : message), isError: true } })
    }
  } else send({ error: { code: -32601, message: 'Method not found' } })
}

const input = createInterface({ input: process.stdin, crlfDelay: Infinity })
for await (const line of input) {
  if (!line || line.length > 128000) continue
  let message
  try { message = JSON.parse(line) } catch (_error) { continue }
  await handle(message)
}
