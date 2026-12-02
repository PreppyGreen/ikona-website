import { adminTokenUrl } from '../../../shared/shopify/admin-token'
import { readOnlineTokenReviewer, verifyShopifySessionToken, type DeskReviewer } from '../../../shared/shopify/admin-session'
import { DEVELOPMENT_STORE_DOMAIN } from '../../../shared/shopify/catalogue-provision'
import { normaliseStoreDomain, type ShopifyEnv } from '../../../shared/shopify/config'
import { ShopifyRequestError } from '../../../shared/shopify/errors'
import { accountDevUiEnabled } from '../../../shared/shopify/oauth'

export interface DeskAuthSuccess {
  ok: true
  mode: 'staff' | 'local-preview'
  reviewer: DeskReviewer | null
  accessToken: string | null
  storeDomain: typeof DEVELOPMENT_STORE_DOMAIN
}

export interface DeskAuthFailure {
  ok: false
  status: 401 | 403 | 503
  reason: string
}

export function professionalDeskPreviewEnabled(environment: string | undefined, flag: unknown): boolean {
  return accountDevUiEnabled(environment, flag)
}

export async function authoriseProfessionalDesk(input: {
  authorization: string | null
  env: ShopifyEnv
  environment: string | undefined
  preview: unknown
  now: number
  fetchImpl?: typeof fetch
}): Promise<DeskAuthSuccess | DeskAuthFailure> {
  const storeDomain = normaliseStoreDomain(input.env.NUXT_SHOPIFY_STORE_DOMAIN)
  const clientId = input.env.NUXT_SHOPIFY_ADMIN_CLIENT_ID?.trim() ?? ''
  const clientSecret = input.env.NUXT_SHOPIFY_ADMIN_CLIENT_SECRET?.trim() ?? ''
  if (storeDomain !== DEVELOPMENT_STORE_DOMAIN || clientId.length === 0 || clientSecret.length === 0) {
    return { ok: false, status: 503, reason: 'The development store is not configured.' }
  }
  const header = input.authorization?.trim() ?? ''
  if (header.length === 0) {
    if (professionalDeskPreviewEnabled(input.environment, input.preview)) {
      return { ok: true, mode: 'local-preview', reviewer: null, accessToken: null, storeDomain }
    }
    return { ok: false, status: 401, reason: 'A Shopify Admin session is required.' }
  }
  const match = /^Bearer\s+([A-Za-z0-9._-]+)$/i.exec(header)
  if (!match?.[1]) {
    return { ok: false, status: 401, reason: 'The session token is malformed.' }
  }
  const verified = verifyShopifySessionToken(match[1], {
    secret: clientSecret,
    clientId,
    storeDomain,
    now: input.now,
  })
  if (!verified.ok) {
    const status = verified.reason === 'store' ? 403 : 401
    return { ok: false, status, reason: 'The Shopify Admin session was rejected.' }
  }
  const reviewer = await exchangeOnlineToken({
    storeDomain,
    clientId,
    clientSecret,
    sessionToken: match[1],
    fetchImpl: input.fetchImpl,
  })
  if (!reviewer.ok) {
    return reviewer
  }
  return {
    ok: true,
    mode: 'staff',
    reviewer: reviewer.reviewer,
    accessToken: reviewer.accessToken,
    storeDomain,
  }
}

async function exchangeOnlineToken(input: {
  storeDomain: string
  clientId: string
  clientSecret: string
  sessionToken: string
  fetchImpl?: typeof fetch
}): Promise<{ ok: true, reviewer: DeskReviewer, accessToken: string } | DeskAuthFailure> {
  const body = new URLSearchParams()
  body.set('client_id', input.clientId)
  body.set('client_secret', input.clientSecret)
  body.set('grant_type', 'urn:ietf:params:oauth:grant-type:token-exchange')
  body.set('subject_token', input.sessionToken)
  body.set('subject_token_type', 'urn:ietf:params:oauth:token-type:id_token')
  body.set('requested_token_type', 'urn:shopify:params:oauth:token-type:online-access-token')
  const fetchImpl = input.fetchImpl ?? fetch
  let response: Response
  try {
    response = await fetchImpl(adminTokenUrl(input.storeDomain), {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      signal: AbortSignal.timeout(8_000),
    })
  }
  catch {
    return { ok: false, status: 503, reason: 'The staff session could not be confirmed.' }
  }
  if (!response.ok) {
    return { ok: false, status: 401, reason: 'The staff session could not be confirmed.' }
  }
  let payload: unknown
  try {
    payload = await response.json()
  }
  catch {
    return { ok: false, status: 503, reason: 'The staff session could not be confirmed.' }
  }
  const reviewer = readOnlineTokenReviewer(payload)
  const accessToken = payload && typeof payload === 'object' ? (payload as { access_token?: unknown }).access_token : null
  if (!reviewer || typeof accessToken !== 'string' || accessToken.length === 0) {
    return { ok: false, status: 401, reason: 'The staff session did not identify a reviewer.' }
  }
  return { ok: true, reviewer, accessToken }
}

export function deskFailureStatus(error: unknown): DeskAuthFailure {
  if (error instanceof ShopifyRequestError && error.status === 401) {
    return { ok: false, status: 401, reason: 'The staff session could not be confirmed.' }
  }
  return { ok: false, status: 503, reason: 'The application could not be read.' }
}
