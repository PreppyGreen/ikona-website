import { createHash, randomBytes } from 'node:crypto'
import { secretsMatch } from '../security/origin.ts'
import { isAllowedShopifyUrl, isPinnedCustomerGraphqlUrl } from './endpoints.ts'

const CALLBACK_QUERY_KEYS = new Set(['code', 'state', 'error'])
const OAUTH_SCOPE = 'openid email customer-account-api:full'

export interface PkcePair {
  verifier: string
  challenge: string
  method: 'S256'
}

export function codeChallengeS256(verifier: string): string {
  return createHash('sha256').update(verifier).digest('base64url')
}

export function createPkcePair(): PkcePair {
  const verifier = randomBytes(32).toString('base64url')
  return { verifier, challenge: codeChallengeS256(verifier), method: 'S256' }
}

export function createOpaqueValue(): string {
  return randomBytes(32).toString('base64url')
}

export interface OpenIdConfiguration {
  authorizationEndpoint: string
  tokenEndpoint: string
  endSessionEndpoint: string
}

export function readOpenIdConfiguration(value: unknown, storeDomain: string): OpenIdConfiguration | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const record = value as Record<string, unknown>
  const authorizationEndpoint = record.authorization_endpoint
  const tokenEndpoint = record.token_endpoint
  const endSessionEndpoint = record.end_session_endpoint
  if (typeof authorizationEndpoint !== 'string' || typeof tokenEndpoint !== 'string' || typeof endSessionEndpoint !== 'string') {
    return null
  }
  if (![authorizationEndpoint, tokenEndpoint, endSessionEndpoint].every(item => isAllowedShopifyUrl(item, storeDomain))) {
    return null
  }
  return { authorizationEndpoint, tokenEndpoint, endSessionEndpoint }
}

export function readCustomerGraphqlUrl(value: unknown, storeDomain: string): string | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const graphqlApi = (value as Record<string, unknown>).graphql_api
  if (typeof graphqlApi !== 'string' || !isPinnedCustomerGraphqlUrl(graphqlApi, storeDomain)) {
    return null
  }
  return graphqlApi
}

export function buildAuthorizationUrl(input: {
  authorizationEndpoint: string
  clientId: string
  redirectUri: string
  state: string
  nonce: string
  challenge: string
}): string {
  const url = new URL(input.authorizationEndpoint)
  url.searchParams.set('scope', OAUTH_SCOPE)
  url.searchParams.set('client_id', input.clientId)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('redirect_uri', input.redirectUri)
  url.searchParams.set('state', input.state)
  url.searchParams.set('nonce', input.nonce)
  url.searchParams.set('locale', 'en')
  url.searchParams.set('region_country', 'GB')
  url.searchParams.set('code_challenge', input.challenge)
  url.searchParams.set('code_challenge_method', 'S256')
  return url.toString()
}

export type CallbackAssessment
  = { ok: true, code: string }
    | { ok: false, reason: 'state' | 'provider-error' | 'missing-code' | 'unexpected-parameter' }

export function assessCallback(query: Record<string, string | undefined>, expectedState: string | undefined): CallbackAssessment {
  const unexpected = Object.keys(query).filter(key => query[key] !== undefined && !CALLBACK_QUERY_KEYS.has(key))
  if (unexpected.length > 0) {
    return { ok: false, reason: 'unexpected-parameter' }
  }
  if (query.error) {
    return { ok: false, reason: 'provider-error' }
  }
  if (!expectedState || !query.state || !secretsMatch(expectedState, query.state)) {
    return { ok: false, reason: 'state' }
  }
  if (!query.code) {
    return { ok: false, reason: 'missing-code' }
  }
  return { ok: true, code: query.code }
}

export function authorizationCodeBody(input: {
  clientId: string
  redirectUri: string
  code: string
  verifier: string
}): URLSearchParams {
  const body = new URLSearchParams()
  body.set('grant_type', 'authorization_code')
  body.set('client_id', input.clientId)
  body.set('redirect_uri', input.redirectUri)
  body.set('code', input.code)
  body.set('code_verifier', input.verifier)
  return body
}

export function refreshTokenBody(clientId: string, refreshToken: string): URLSearchParams {
  const body = new URLSearchParams()
  body.set('grant_type', 'refresh_token')
  body.set('client_id', clientId)
  body.set('refresh_token', refreshToken)
  return body
}

export interface TokenSet {
  accessToken: string
  expiresIn: number
  idToken: string
  refreshToken: string | null
}

export function readTokenSet(value: unknown): TokenSet | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const record = value as Record<string, unknown>
  if (typeof record.access_token !== 'string' || typeof record.expires_in !== 'number') {
    return null
  }
  const refreshToken = typeof record.refresh_token === 'string' ? record.refresh_token : null
  return {
    accessToken: record.access_token,
    expiresIn: record.expires_in,
    idToken: typeof record.id_token === 'string' ? record.id_token : '',
    refreshToken,
  }
}

export function idTokenNonce(idToken: string): string | null {
  const payload = idToken.split('.')[1]
  if (!payload) {
    return null
  }
  try {
    const json = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { nonce?: unknown }
    return typeof json.nonce === 'string' ? json.nonce : null
  }
  catch {
    return null
  }
}

export function nonceMatches(idToken: string, expectedNonce: string): boolean {
  const nonce = idTokenNonce(idToken)
  return nonce !== null && secretsMatch(nonce, expectedNonce)
}

export function buildLogoutUrl(endSessionEndpoint: string, idToken: string, postLogoutRedirectUri: string): string {
  const url = new URL(endSessionEndpoint)
  url.searchParams.set('id_token_hint', idToken)
  url.searchParams.set('post_logout_redirect_uri', postLogoutRedirectUri)
  return url.toString()
}
