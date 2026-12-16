/**
 * The three adapters between pi-ai's auth model and the harness credential
 * plane. Every pi-ai-specific concept stays on this side of them: the harness
 * seams they consume — `ctx.credentials` records and `ctx.authorization` flows —
 * name nothing from this library, so another adapter family can arrive with a
 * different auth model and share the same two seams.
 *
 * @module dsh-llm-pi-ai/auth
 */

import { randomBytes } from 'node:crypto'
import { homedir } from 'node:os'
import { access, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join, resolve as resolvePath } from 'node:path'
import type { AuthContext, Credential, CredentialInfo, CredentialStore, OAuthCredential } from '@earendil-works/pi-ai'
import type { Context } from '@deepseek-ai/cordis'
import {
  credentialKey, credentialKeyId, credentialKeyScope, credentialRef, isCredentialKeySegment, isCredentialRefName,
} from '@deepseek-ai/dsh-credentials'
import type { CredentialKey, CredentialProvider, CredentialRecord } from '@deepseek-ai/dsh-credentials'
import { launchEnvironmentOf } from '@deepseek-ai/dsh-launch-environment'
import { LlmError } from '@deepseek-ai/dsh-llm'

/**
 * The record scope every credential this adapter family stores is written
 * under. It is the plugin's registered name, which is what tells a later
 * reader — a configuration UI, or a second adapter family serving the same
 * provider name — that this plugin owns the format inside the record.
 */
export const RECORD_SCOPE = 'llm-pi-ai'

/**
 * The record address for one pi-ai provider id.
 * @param providerId - pi-ai's own provider id, which is also the harness route key.
 * @returns the scoped credential key this adapter family reads and writes.
 */
export function recordKeyFor(providerId: string): CredentialKey {
  return credentialKey(RECORD_SCOPE, providerId)
}

/**
 * The JSON image of one grant payload: plain objects lose their
 * explicitly-undefined members and array entries JSON cannot hold become
 * null, exactly as `JSON.stringify` would render them. pi-ai credentials
 * idiomatically carry optional members as explicit `undefined` (a github.com
 * Copilot grant holds `enterpriseUrl: undefined`), which the credential
 * store's strict validator refuses as unrepresentable. Everything else —
 * non-finite numbers and foreign prototypes included — passes through
 * untouched, so a genuinely unstorable value still fails loud at the store.
 * @param value - the value to render.
 * @returns the value's JSON image.
 */
function jsonImage(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(entry => entry === undefined ? null : jsonImage(entry))
  if (typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype) {
    const image: Record<string, unknown> = {}
    for (const [key, member] of Object.entries(value)) {
      if (member !== undefined) image[key] = jsonImage(member)
    }
    return image
  }
  return value
}

/**
 * Translate a stored record into the credential pi-ai expects.
 *
 * An `api-key` record is structural on both sides, so it is rebuilt field by
 * field. A `grant` payload is pi-ai's own OAuth credential, stored verbatim:
 * the seam treats it as opaque JSON precisely so a library that owns a token
 * format keeps owning it, refresh fields and all.
 * @param record - the stored record, or undefined when nothing is stored.
 * @returns the pi-ai credential, or undefined for an absent record.
 */
function toPiCredential(record: CredentialRecord | undefined): Credential | undefined {
  if (record === undefined) return undefined
  if (record.kind === 'api-key') {
    return {
      type: 'api_key',
      ...record.key === undefined ? {} : { key: record.key },
      ...record.env === undefined ? {} : { env: { ...record.env } },
    }
  }
  return record.payload as Credential
}

/**
 * Translate a pi-ai credential into the record to store.
 * @param credential - what a login or refresh produced.
 * @returns the record to commit, in the union the credential seam stores.
 */
function toRecord(credential: Credential): CredentialRecord {
  if (credential.type === 'api_key') {
    return {
      kind: 'api-key',
      ...credential.key === undefined ? {} : { key: credential.key },
      ...credential.env === undefined ? {} : { env: { ...credential.env } },
    }
  }
  return { kind: 'grant', payload: jsonImage(credential) }
}

/**
 * The credential service, or the failure that names what is missing. Reads
 * answer "nothing stored" without a service, because a composition with no
 * credential plane genuinely holds no credential; writes refuse, because a
 * login whose grant silently evaporated would report success and then fail
 * every request.
 * @param ctx - the plugin context.
 * @returns the live service.
 * @throws {LlmError} code `NO_CREDENTIAL_STORE` when none is mounted.
 */
function writableStore(ctx: Context): CredentialProvider {
  const credentials = ctx.get('credentials')
  if (credentials === undefined) {
    throw new LlmError(
      'llm-pi-ai: this composition mounts no credentials service, so there is nowhere to store the'
      + ' credential a sign-in produces; mount one (dsh-credentials-local) to sign in',
      'NO_CREDENTIAL_STORE',
    )
  }
  return credentials
}

const CODEX_JWT_CLAIM_PATH = 'https://api.openai.com/auth'

/** Expand a leading `~`, `~/`, or `~\` against the host user's home directory. */
function expandHomePath(path: string): string {
  if (path === '~') return homedir()
  if (path.startsWith('~/') || path.startsWith('~\\')) return resolvePath(homedir(), path.slice(2))
  return path
}

/** Narrow an unknown JSON value to a plain object mapping. */
function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Decode the JSON payload of a three-part JWT without verifying its signature. */
function decodeJwtPayload(token: string): Record<string, unknown> | undefined {
  const parts = token.split('.')
  if (parts.length !== 3 || !parts[1]) return undefined
  try {
    const decoded: unknown = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'))
    return isPlainRecord(decoded) ? decoded : undefined
  } catch {
    // Non-JWT or malformed token payload: caller falls back to immediate refresh and explicit account_id.
    return undefined
  }
}

/** Parse one Codex CLI `auth.json` document without quoting secret values in diagnostics. */
function parseCodexAuthDocument(text: string, filename: string): Record<string, unknown> {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch (error) {
    throw new LlmError(`llm-pi-ai: invalid JSON in authFile "${filename}"`, 'INVALID_CREDENTIAL', { cause: error })
  }
  if (!isPlainRecord(parsed)) {
    throw new LlmError(`llm-pi-ai: authFile "${filename}" must contain a JSON object`, 'INVALID_CREDENTIAL')
  }
  return parsed
}

/** Project Codex CLI `auth.json` token fields into pi-ai's OAuth credential format. */
function credentialFromCodexAuth(document: Record<string, unknown>): OAuthCredential | undefined {
  const tokens = document['tokens']
  if (!isPlainRecord(tokens)) return undefined
  const access = tokens['access_token']
  const refresh = tokens['refresh_token']
  if (typeof access !== 'string' || access.length === 0 || typeof refresh !== 'string' || refresh.length === 0) {
    return undefined
  }
  const jwt = decodeJwtPayload(access)
  const exp = jwt?.['exp']
  const expires = typeof exp === 'number' && Number.isFinite(exp) ? exp * 1000 : 0
  const explicitAccountId = tokens['account_id']
  const jwtAuth = jwt?.[CODEX_JWT_CLAIM_PATH]
  const jwtAccountId = isPlainRecord(jwtAuth) ? jwtAuth['chatgpt_account_id'] : undefined
  const accountId = typeof explicitAccountId === 'string' && explicitAccountId.length > 0
    ? explicitAccountId
    : (typeof jwtAccountId === 'string' && jwtAccountId.length > 0 ? jwtAccountId : undefined)
  return {
    type: 'oauth',
    access,
    refresh,
    expires,
    ...accountId === undefined ? {} : { accountId },
  }
}

interface LoadedCodexAuthFile {
  filename: string
  document: Record<string, unknown>
  credential: OAuthCredential | undefined
}

/** Read a Codex CLI `auth.json` file; absent files return `undefined`, unreadable or malformed files fail loud. */
async function readCodexAuthFile(path: string): Promise<LoadedCodexAuthFile | undefined> {
  const filename = expandHomePath(path)
  let text: string
  try {
    text = await readFile(filename, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException | null)?.code === 'ENOENT') return undefined
    throw new LlmError(`llm-pi-ai: could not read authFile "${filename}"`, 'INVALID_CREDENTIAL', { cause: error })
  }
  const document = parseCodexAuthDocument(text, filename)
  return { filename, document, credential: credentialFromCodexAuth(document) }
}

/** Atomically update token fields in a Codex CLI `auth.json` file while preserving untouched keys. */
async function writeCodexAuthFile(
  filename: string,
  document: Record<string, unknown>,
  credential: OAuthCredential,
): Promise<void> {
  const existingTokens = document['tokens'] as Record<string, unknown>
  const accountId = credential['accountId']
  const nextTokens: Record<string, unknown> = {
    ...existingTokens,
    access_token: credential.access,
    refresh_token: credential.refresh,
    ...typeof accountId === 'string' && accountId.length > 0 ? { account_id: accountId } : {},
  }
  const nextDocument: Record<string, unknown> = {
    ...document,
    tokens: nextTokens,
    last_refresh: new Date().toISOString(),
  }
  const tempPath = join(dirname(filename), `.auth.${randomBytes(6).toString('hex')}.tmp`)
  await writeFile(tempPath, `${JSON.stringify(nextDocument, null, 2)}\n`, { mode: 0o600 })
  await rename(tempPath, filename)
}

/**
 * A pi-ai `CredentialStore` over the harness credential records and optional
 * per-route Codex CLI `auth.json` files.
 *
 * pi-ai runs OAuth refresh *inside* `modify()`, so this store's exclusion has
 * to cover a network round trip rather than a file rename — which is why the
 * record write path takes a wait limit of its own rather than the short one a
 * local write would need.
 *
 * pi-ai asks this store about every provider in the collection, hand-declared
 * routes included, and a route key is an arbitrary settings dict key while a
 * record id is not. An id outside the record grammar can never have stored a
 * record, so reads answer "nothing stored" and a delete has nothing to remove;
 * only `modify` refuses it, because a write that cannot land must not report
 * that it did.
 * @param ctx - the plugin context carrying the optional `ctx.credentials`.
 * @param authFileFor - optional resolver returning a route's local Codex CLI `auth.json` path.
 * @returns the store to hand `createModels()`.
 */
export function credentialStoreFrom(
  ctx: Context,
  authFileFor?: (providerId: string) => string | undefined,
): CredentialStore {
  const fileLocks = new Map<string, Promise<void>>()
  const serializeFile = async <T>(filename: string, operation: () => Promise<T>): Promise<T> => {
    const previous = fileLocks.get(filename) ?? Promise.resolve()
    const task = previous.then(operation)
    const settled = task.then(() => undefined, () => undefined)
    fileLocks.set(filename, settled)
    try {
      return await task
    } finally {
      if (fileLocks.get(filename) === settled) fileLocks.delete(filename)
    }
  }
  return {
    async read(providerId) {
      const authFile = authFileFor?.(providerId)
      if (authFile !== undefined) {
        const loaded = await readCodexAuthFile(authFile)
        if (loaded?.credential !== undefined) return loaded.credential
      }
      const credentials = ctx.get('credentials')
      if (credentials === undefined) return undefined
      if (!isCredentialKeySegment(providerId)) return undefined
      return toPiCredential(await credentials.readRecord(recordKeyFor(providerId)))
    },
    async list(): Promise<readonly CredentialInfo[]> {
      const stored = await ctx.get('credentials')?.listRecords() ?? []
      const mine: CredentialInfo[] = []
      for (const entry of stored) {
        // Records another plugin owns are not this collection's to report:
        // their payloads are written in a format pi-ai never agreed to.
        if (credentialKeyScope(entry.key) !== RECORD_SCOPE) continue
        mine.push({
          providerId: credentialKeyId(entry.key),
          type: entry.kind === 'api-key' ? 'api_key' : 'oauth',
        })
      }
      return mine
    },
    async modify(providerId, mutate) {
      const authFile = authFileFor?.(providerId)
      if (authFile !== undefined) {
        const filename = expandHomePath(authFile)
        const result = await serializeFile(filename, async () => {
          const loaded = await readCodexAuthFile(filename)
          if (loaded?.credential === undefined) return undefined
          const next = await mutate(loaded.credential)
          if (next === undefined) return { handled: true as const, value: loaded.credential }
          if (next.type !== 'oauth') {
            throw new LlmError(
              `llm-pi-ai: authFile "${loaded.filename}" only supports OAuth credentials`,
              'INVALID_CREDENTIAL',
            )
          }
          await writeCodexAuthFile(loaded.filename, loaded.document, next)
          return { handled: true as const, value: next }
        })
        if (result !== undefined) return result.value
      }
      if (!isCredentialKeySegment(providerId)) {
        throw new LlmError(
          `llm-pi-ai: provider id "${providerId}" cannot address a stored credential record (a record id is a`
          + ' lowercase hyphenated identifier); authenticate this route through apiKeyEnv instead of a stored'
          + ' credential',
          'UNSTORABLE_PROVIDER_ID',
        )
      }
      const stored = await writableStore(ctx).modifyRecord(recordKeyFor(providerId), async (current) => {
        const next = await mutate(toPiCredential(current))
        return next === undefined ? undefined : toRecord(next)
      })
      return toPiCredential(stored)
    },
    // `async` so a missing service reaches the caller as a rejection: pi-ai's
    // store contract is promise-returning, and a synchronous throw would
    // escape the `ModelsError` wrapper every other storage failure gets.
    async delete(providerId) {
      if (!isCredentialKeySegment(providerId)) return
      await writableStore(ctx).deleteRecord(recordKeyFor(providerId))
    },
  }
}

/**
 * A pi-ai `AuthContext` over the harness credential plane and the host
 * filesystem.
 *
 * `env()` answers from the credential seam first, so a value a deployment
 * stored through the harness is found by a provider's own ambient discovery —
 * without this, that discovery reads only the process environment and a stored
 * `AWS_ACCESS_KEY_ID` is invisible to it. `fileExists()` answers about the host
 * process's own filesystem rather than the workspace `ctx.fs` seam, because the
 * paths it is asked about (`~/.aws/credentials`, application-default
 * credentials) are facts about where this process runs, not about the project
 * under edit.
 * @param ctx - the plugin context carrying the optional `ctx.credentials`.
 * @returns the auth context to hand `createModels()`.
 */
export function authContextFrom(ctx: Context): AuthContext {
  return {
    async env(name) {
      // pi-ai asks about arbitrary provider-declared names; one that is not a
      // POSIX identifier can never have been stored as a reference, and asking
      // the seam would throw instead of answering "not set".
      if (isCredentialRefName(name)) {
        const credentials = ctx.get('credentials')
        const hit = await credentials?.resolve(credentialRef(name))
        if (hit !== undefined) return hit.value
      }
      return launchEnvironmentOf(ctx).get(name)?.value
    },
    async fileExists(path) {
      const expanded = expandHomePath(path)
      try {
        await access(expanded)
        return true
      } catch {
        // Absent, unreadable, or a broken symlink — every one of which means
        // this ambient credential source cannot be used, which is the only
        // distinction the caller makes.
        return false
      }
    },
  }
}
