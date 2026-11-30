import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const script = fileURLToPath(new URL('../../../packages/bundle/desktop-custom/muse/server.mjs', import.meta.url))

async function send(url: string, key: string, messages: unknown[]) {
  const child = spawn(process.execPath, [script], {
    env: { ...process.env, MUSE2API_URL: url, MUSE2API_API_KEY: key },
    stdio: 'pipe',
  })
  let output = ''
  let error = ''
  child.stdout.setEncoding('utf8').on('data', (text: string) => { output += text })
  child.stderr.setEncoding('utf8').on('data', (text: string) => { error += text })
  const ended = new Promise<number | null>((resolve, reject) => {
    child.once('error', reject)
    child.once('close', resolve)
  })
  child.stdin.on('error', () => {})
  child.stdin.end(messages.map(entry => JSON.stringify(entry)).join('\n') + '\n')
  expect(await ended, error).toBe(0)
  return output.trim().split('\n').map(line => JSON.parse(line) as { id: number; result: unknown })
}

function request(id: number, method: string, params: object = {}) {
  return { jsonrpc: '2.0', id, method, params }
}

it('uses the provided Muse credential and never requests a gateway without one', async () => {
  const observed: Array<{ url: string | undefined; authorization: string | undefined; body: string }> = []
  const server = createServer((req, res) => {
    let body = ''
    req.setEncoding('utf8').on('data', (chunk: string) => { body += chunk })
    req.on('end', () => {
      observed.push({ url: req.url, authorization: req.headers.authorization, body })
      res.setHeader('content-type', 'application/json')
      res.end(JSON.stringify({ choices: [{ message: { content: `fixture reply (${req.headers.authorization})` } }] }))
    })
  })
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  try {
    const address = server.address()
    if (typeof address !== 'object' || address === null) throw new Error('No fixture port')
    const url = `http://127.0.0.1:${address.port}`
    const chat = request(3, 'tools/call', { name: 'chat', arguments: { prompt: 'Example' } })
    const replies = await send(url, '', [request(1, 'initialize', { protocolVersion: '2024-11-05' }), request(2, 'tools/list'), chat])
    expect(replies.find(reply => reply.id === 1)?.result).toMatchObject({ serverInfo: { name: 'muse-mcp' } })
    expect(replies.find(reply => reply.id === 2)?.result).toMatchObject({ tools: expect.arrayContaining([expect.objectContaining({ name: 'chat' })]) })
    expect(replies.find(reply => reply.id === 3)?.result).toMatchObject({ isError: true })
    expect(observed).toEqual([])

    const authenticated = await send(url, 'fixture-muse-key', [chat])
    expect(authenticated[0]?.result).toMatchObject({ content: [{ type: 'text', text: 'fixture reply (Bearer [redacted])' }] })
    expect(observed).toHaveLength(1)
    expect(observed[0]).toMatchObject({ url: '/v1/chat/completions', authorization: 'Bearer fixture-muse-key' })
    expect(JSON.parse(observed[0]!.body)).toMatchObject({ model: 'muse-spark-1.3', messages: [{ role: 'user', content: 'Example' }] })
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
  }
})
