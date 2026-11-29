import { adminRequest } from './clients.ts'
import { ShopifyRequestError } from './errors.ts'
import type { GraphQLSuccess } from './graphql.ts'
import { SHOPIFY_REQUEST_TIMEOUT_MS } from './version.ts'

/** Renew while the token still has this much life left, so a slow request does not present an expired token. */
export const ADMIN_TOKEN_REFRESH_MARGIN_MS = 5 * 60 * 1000

interface CachedAdminToken {
  accessToken: string
  expiresAt: number
}

const cache = new Map<string, CachedAdminToken>()
const inflight = new Map<string, Promise<CachedAdminToken>>()

export function clearAdminTokenCache(): void {
  cache.clear()
  inflight.clear()
}

export function adminTokenUrl(storeDomain: string): string {
  return `https://${storeDomain}/admin/oauth/access_token`
}

function tokenFailureMessage(body: Record<string, unknown>, secrets: readonly string[]): string {
  if (typeof body.error_description !== 'string') {
    return 'Shopify token request failed'
  }
  let text = body.error_description.trim().replace(/\b(?:shpat|shpca|shpss|shpct)_[A-Za-z0-9]+/g, '[redacted]')
  for (const secret of secrets) {
    if (secret.length >= 8 && text.includes(secret)) {
      text = text.split(secret).join('[redacted]')
    }
  }
  if (text.length === 0 || text.length > 180) {
    return 'Shopify token request failed'
  }
  return `Shopify token request failed. ${text}`
}

function cacheKey(storeDomain: string, clientId: string): string {
  return `${storeDomain}\n${clientId}`
}

function readTokenResponse(value: unknown, now: number): CachedAdminToken {
  if (!value || typeof value !== 'object') {
    throw new ShopifyRequestError('Shopify token request failed', {
      status: 200,
      requestId: null,
      codes: ['TOKEN'],
    })
  }
  const record = value as Record<string, unknown>
  const accessToken = record.access_token
  const expiresIn = record.expires_in
  if (typeof accessToken !== 'string' || accessToken.length === 0 || typeof expiresIn !== 'number' || expiresIn <= 0) {
    throw new ShopifyRequestError('Shopify token request failed', {
      status: 200,
      requestId: null,
      codes: ['TOKEN'],
    })
  }
  return { accessToken, expiresAt: now + expiresIn * 1000 }
}

async function requestAdminToken(input: {
  storeDomain: string
  clientId: string
  clientSecret: string
  fetchImpl?: typeof fetch
}, now: number): Promise<CachedAdminToken> {
  const body = new URLSearchParams()
  body.set('grant_type', 'client_credentials')
  body.set('client_id', input.clientId)
  body.set('client_secret', input.clientSecret)
  const fetchImpl = input.fetchImpl ?? fetch
  let response: Response
  try {
    response = await fetchImpl(adminTokenUrl(input.storeDomain), {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
      signal: AbortSignal.timeout(SHOPIFY_REQUEST_TIMEOUT_MS),
    })
  }
  catch (error) {
    const name = error instanceof Error ? error.name : ''
    const timedOut = name === 'TimeoutError' || name === 'AbortError'
    throw new ShopifyRequestError(timedOut ? 'Shopify request timed out' : 'Shopify request failed', {
      status: 0,
      requestId: null,
      codes: [timedOut ? 'TIMEOUT' : 'NETWORK'],
    })
  }
  if (!response.ok) {
    const codes = ['TOKEN']
    const allowed = new Set(['invalid_request', 'invalid_client', 'invalid_grant', 'unauthorized_client', 'access_denied', 'unsupported_grant_type'])
    let message = 'Shopify token request failed'
    try {
      const body = await response.json() as Record<string, unknown>
      if (typeof body.error === 'string' && allowed.has(body.error)) {
        codes.push(body.error)
      }
      message = tokenFailureMessage(body, [input.clientId, input.clientSecret])
    }
    catch {
      // The response body is not included. It can contain the client secret.
    }
    throw new ShopifyRequestError(message, {
      status: response.status,
      requestId: response.headers.get('x-request-id'),
      codes,
    })
  }
  try {
    return readTokenResponse(await response.json() as unknown, now)
  }
  catch (error) {
    if (error instanceof ShopifyRequestError) {
      throw error
    }
    throw new ShopifyRequestError('Shopify token request failed', {
      status: response.status,
      requestId: response.headers.get('x-request-id'),
      codes: ['TOKEN'],
    })
  }
}

export async function getAdminAccessToken(input: {
  storeDomain: string
  clientId: string
  clientSecret: string
  now?: number
  force?: boolean
  fetchImpl?: typeof fetch
}): Promise<string> {
  const now = input.now ?? Date.now()
  const key = cacheKey(input.storeDomain, input.clientId)
  if (!input.force) {
    const cached = cache.get(key)
    if (cached && now < cached.expiresAt - ADMIN_TOKEN_REFRESH_MARGIN_MS) {
      return cached.accessToken
    }
  }
  const pending = inflight.get(key) ?? requestAdminToken(input, now).then((result) => {
    cache.set(key, result)
    return result
  })
  if (!inflight.has(key)) {
    inflight.set(key, pending)
  }
  try {
    return (await pending).accessToken
  }
  finally {
    if (inflight.get(key) === pending) {
      inflight.delete(key)
    }
  }
}

export async function adminGraphql<T>(input: {
  storeDomain: string
  clientId: string
  clientSecret: string
  query: string
  variables?: Record<string, unknown>
  now?: number
  fetchImpl?: typeof fetch
}): Promise<GraphQLSuccess<T>> {
  const key = cacheKey(input.storeDomain, input.clientId)
  const send = async (force: boolean) => {
    const token = await getAdminAccessToken({ ...input, force })
    try {
      return await adminRequest<T>({
        storeDomain: input.storeDomain,
        token,
        query: input.query,
        variables: input.variables,
        extraSecrets: [input.clientSecret],
        fetchImpl: input.fetchImpl,
      })
    }
    catch (error) {
      if (error instanceof ShopifyRequestError && error.status === 401) {
        const cached = cache.get(key)
        if (!cached || cached.accessToken === token) {
          cache.delete(key)
        }
      }
      throw error
    }
  }
  try {
    return await send(false)
  }
  catch (error) {
    if (!(error instanceof ShopifyRequestError) || error.status !== 401) {
      throw error
    }
    return await send(false)
  }
}
