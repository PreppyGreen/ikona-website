import { createHash, createPublicKey, randomBytes, verify as verifySignature } from 'node:crypto'
import { isCollectionHandle, isProductHandle } from '../content/shop.ts'
import { secretsMatch } from '../security/origin.ts'
import { isAllowedShopifyUrl, isPinnedCustomerGraphqlUrl } from './endpoints.ts'

const SECURITY_CALLBACK_KEYS = new Set(['code', 'state', 'error'])
const ERROR_METADATA_KEYS = new Set(['error_description', 'error_uri'])
const OAUTH_SCOPE = 'openid email customer-account-api:full'
const OAUTH_ERROR_CODE = /^[A-Za-z0-9_]{1,128}$/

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
  issuer: string
  authorizationEndpoint: string
  tokenEndpoint: string
  endSessionEndpoint: string
  jwksUri: string
  authorizationResponseIssParameterSupported: boolean
}

export function readOpenIdConfiguration(value: unknown, storeDomain: string): OpenIdConfiguration | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const record = value as Record<string, unknown>
  const issuer = record.issuer
  const authorizationEndpoint = record.authorization_endpoint
  const tokenEndpoint = record.token_endpoint
  const endSessionEndpoint = record.end_session_endpoint
  const jwksUri = record.jwks_uri
  if (typeof issuer !== 'string' || typeof authorizationEndpoint !== 'string' || typeof tokenEndpoint !== 'string' || typeof endSessionEndpoint !== 'string' || typeof jwksUri !== 'string') {
    return null
  }
  if (![issuer, authorizationEndpoint, tokenEndpoint, endSessionEndpoint, jwksUri].every(item => isAllowedShopifyUrl(item, storeDomain))) {
    return null
  }
  return {
    issuer,
    authorizationEndpoint,
    tokenEndpoint,
    endSessionEndpoint,
    jwksUri,
    authorizationResponseIssParameterSupported: record.authorization_response_iss_parameter_supported === true,
  }
}

export function accountDevUiEnabled(environment: string | undefined, flag: unknown): boolean {
  if (environment === 'production') {
    return false
  }
  return flag === true || flag === 'true'
}

const RETURN_QUERY_KEYS = ['shade', 'length', 'method', 'sort', 'page'] as const
const RETURN_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const RETURN_PAGE = /^[1-9][0-9]{0,2}$/

function hasControlCharacter(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index)
    if (code <= 31 || code === 127) {
      return true
    }
  }
  return false
}

function safeReturnQuery(key: string, value: string): boolean {
  if (value.length === 0 || value.length > 40) {
    return false
  }
  return key === 'page' ? RETURN_PAGE.test(value) : RETURN_SLUG.test(value)
}

function storefrontReturnPath(value: string): string | null {
  const trimmed = value.trim()
  if (trimmed.length === 0 || trimmed.length > 512 || trimmed.includes('\\') || hasControlCharacter(trimmed)) {
    return null
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) || trimmed.startsWith('//')) {
    return null
  }
  let decoded = trimmed
  for (let attempt = 0; attempt < 2 && decoded.includes('%'); attempt += 1) {
    try {
      const next = decodeURIComponent(decoded)
      if (next === decoded) {
        break
      }
      decoded = next
    }
    catch {
      return null
    }
  }
  if (decoded.length > 512 || /^[a-z][a-z0-9+.-]*:/i.test(decoded) || decoded.startsWith('//') || decoded.includes('\\') || hasControlCharacter(decoded) || !decoded.startsWith('/')) {
    return null
  }
  const rawPath = decoded.split('?')[0] ?? ''
  if (rawPath.split('/').some(segment => segment === '.' || segment === '..')) {
    return null
  }
  let url: URL
  try {
    url = new URL(decoded, 'https://return.invalid')
  }
  catch {
    return null
  }
  if (url.origin !== 'https://return.invalid' || url.username || url.password || url.hash) {
    return null
  }
  const segments = url.pathname.split('/')
  if (segments[0] !== '' || segments.slice(1).some(segment => segment === '' || segment === '.' || segment === '..')) {
    return null
  }
  const pathname = url.pathname
  const accountOrder = segments.length === 4
    && segments[1] === 'account'
    && segments[2] === 'orders'
    && /^[1-9]\d{0,18}$/.test(segments[3] ?? '')
  const accountPage = (segments.length === 2 && segments[1] === 'account')
    || (segments.length === 3 && segments[1] === 'account' && (segments[2] === 'orders' || segments[2] === 'addresses'))
  const allowed = pathname === '/'
    || pathname === '/shop'
    || pathname === '/basket'
    || pathname === '/professionals'
    || pathname === '/professionals/apply'
    || accountPage
    || accountOrder
    || (segments.length === 3 && segments[1] === 'collections' && isCollectionHandle(segments[2] ?? ''))
    || (segments.length === 3 && segments[1] === 'products' && isProductHandle(segments[2] ?? ''))
  if (!allowed) {
    return null
  }
  if (pathname.startsWith('/account')) {
    return pathname
  }
  const params = new URLSearchParams()
  for (const key of RETURN_QUERY_KEYS) {
    const queryValue = url.searchParams.get(key)
    if (queryValue && safeReturnQuery(key, queryValue)) {
      params.set(key, queryValue)
    }
  }
  const query = params.toString()
  return query ? `${pathname}?${query}` : pathname
}

export function safeReturnPath(value: string | undefined, devUi: boolean): string {
  if (typeof value !== 'string') {
    return '/'
  }
  if (devUi && value === '/account/dev') {
    return '/account/dev'
  }
  return storefrontReturnPath(value) ?? '/'
}

/** Keeps a storefront return path when a decoded question mark splits its query into sibling parameters. */
export function loginReturnPath(returnTo: string | undefined, query: Record<string, unknown>, devUi: boolean): string {
  const path = safeReturnPath(returnTo, devUi)
  if (path === '/' || path.startsWith('/account')) {
    return path
  }
  const url = new URL(path, 'https://return.invalid')
  for (const key of RETURN_QUERY_KEYS) {
    if (url.searchParams.has(key)) {
      continue
    }
    const value = query[key]
    if (typeof value === 'string' && safeReturnQuery(key, value)) {
      url.searchParams.set(key, value)
    }
  }
  const serialised = url.searchParams.toString()
  return serialised ? `${url.pathname}?${serialised}` : url.pathname
}

export interface RsaJwk {
  kid?: string
  kty?: string
  n?: string
  e?: string
  alg?: string
  use?: string
  [property: string]: unknown
}

export interface JsonWebKeySet {
  keys: RsaJwk[]
}

export function readJsonWebKeySet(value: unknown): JsonWebKeySet | null {
  if (!value || typeof value !== 'object' || !Array.isArray((value as { keys?: unknown }).keys)) {
    return null
  }
  const keys = (value as { keys: unknown[] }).keys.filter((key): key is RsaJwk => Boolean(key) && typeof key === 'object')
  return keys.length > 0 ? { keys } : null
}

export type IdTokenAssessment
  = { ok: true, expiresAt: number }
    | { ok: false, reason: 'algorithm' | 'signature' | 'issuer' | 'audience' | 'expiry' | 'nonce' }

function jwtJson(segment: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(Buffer.from(segment, 'base64url').toString('utf8')) as unknown
    return parsed && typeof parsed === 'object' ? parsed as Record<string, unknown> : null
  }
  catch {
    return null
  }
}

export function verifyIdToken(input: {
  idToken: string
  keys: RsaJwk[]
  issuer: string
  audience: string
  nonce: string
  now?: number
}): IdTokenAssessment {
  const [headerSegment, payloadSegment, signatureSegment] = input.idToken.split('.')
  if (!headerSegment || !payloadSegment || !signatureSegment || input.idToken.split('.').length !== 3) {
    return { ok: false, reason: 'signature' }
  }
  const header = jwtJson(headerSegment)
  const payload = jwtJson(payloadSegment)
  if (!header || !payload || header.alg !== 'RS256' || typeof header.kid !== 'string') {
    return { ok: false, reason: 'algorithm' }
  }
  const jwk = input.keys.find(key => key.kid === header.kid && key.kty === 'RSA')
  if (!jwk) {
    return { ok: false, reason: 'signature' }
  }
  let valid: boolean
  try {
    valid = verifySignature('RSA-SHA256', Buffer.from(`${headerSegment}.${payloadSegment}`), createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(signatureSegment, 'base64url'))
  }
  catch {
    return { ok: false, reason: 'signature' }
  }
  if (!valid) {
    return { ok: false, reason: 'signature' }
  }
  if (payload.iss !== input.issuer) {
    return { ok: false, reason: 'issuer' }
  }
  const audience = payload.aud
  const audiences = typeof audience === 'string' ? [audience] : Array.isArray(audience) ? audience.filter((item): item is string => typeof item === 'string') : []
  if (!audiences.includes(input.audience)) {
    return { ok: false, reason: 'audience' }
  }
  const now = Math.floor((input.now ?? Date.now()) / 1000)
  if (typeof payload.exp !== 'number' || payload.exp <= now - 60) {
    return { ok: false, reason: 'expiry' }
  }
  if (typeof payload.nonce !== 'string' || !secretsMatch(payload.nonce, input.nonce)) {
    return { ok: false, reason: 'nonce' }
  }
  return { ok: true, expiresAt: payload.exp * 1000 }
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

export type CallbackParameter = string | string[]

export type CallbackAssessment
  = { ok: true, code: string, issuer: string | null }
    | { ok: false, reason: 'state' | 'provider-error' | 'missing-code' | 'unexpected-parameter' }

function isOpaqueParameter(value: string): boolean {
  if (value.length === 0 || value.length > 2048) {
    return false
  }
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0
    if (code <= 32 || code === 127) {
      return false
    }
  }
  return true
}

export function assessCallback(query: Record<string, CallbackParameter | undefined>, expectedState: string | undefined): CallbackAssessment {
  const errorValue = query.error
  const singleError = typeof errorValue === 'string'
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || key === 'analytics_trace_id') {
      continue
    }
    if (key === 'iss') {
      if (Array.isArray(value) || !isOpaqueParameter(value)) {
        return { ok: false, reason: 'unexpected-parameter' }
      }
      continue
    }
    if (singleError && ERROR_METADATA_KEYS.has(key)) {
      continue
    }
    if (!SECURITY_CALLBACK_KEYS.has(key) || Array.isArray(value)) {
      return { ok: false, reason: 'unexpected-parameter' }
    }
  }
  if (typeof errorValue === 'string') {
    if (!OAUTH_ERROR_CODE.test(errorValue)) {
      return { ok: false, reason: 'unexpected-parameter' }
    }
    return { ok: false, reason: 'provider-error' }
  }
  const state = query.state
  if (typeof state === 'string' && state.length > 0 && !isOpaqueParameter(state)) {
    return { ok: false, reason: 'unexpected-parameter' }
  }
  if (typeof state !== 'string' || state.length === 0 || !expectedState || !secretsMatch(expectedState, state)) {
    return { ok: false, reason: 'state' }
  }
  const code = query.code
  if (typeof code !== 'string' || code.length === 0) {
    return { ok: false, reason: 'missing-code' }
  }
  if (!isOpaqueParameter(code)) {
    return { ok: false, reason: 'unexpected-parameter' }
  }
  return { ok: true, code, issuer: typeof query.iss === 'string' ? query.iss : null }
}

export function callbackIssuerMatches(received: string | null, configuration: OpenIdConfiguration): boolean {
  if (received === null) {
    return !configuration.authorizationResponseIssParameterSupported
  }
  return secretsMatch(received, configuration.issuer)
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
