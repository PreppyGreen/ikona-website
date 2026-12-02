import { createHmac, timingSafeEqual } from 'node:crypto'
import { DEVELOPMENT_STORE_DOMAIN } from './catalogue-provision.ts'

export interface ShopifySessionClaims {
  sub: string
  aud: string
  iss: string
  dest: string
  shop: string
  exp: number
  nbf: number
}

export type SessionTokenFailure = 'malformed' | 'signature' | 'expired' | 'not-yet-valid' | 'audience' | 'issuer' | 'destination' | 'store'

export type SessionTokenResult =
  | { ok: true, claims: ShopifySessionClaims }
  | { ok: false, reason: SessionTokenFailure }

const JWT_SEGMENT = /^[A-Za-z0-9_-]+$/

function decodeSegment(segment: string): string | null {
  if (!JWT_SEGMENT.test(segment) || segment.length > 8192) {
    return null
  }
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/')
  const pad = padded.length % 4 === 0 ? '' : '='.repeat(4 - (padded.length % 4))
  try {
    return Buffer.from(padded + pad, 'base64').toString('utf8')
  }
  catch {
    return null
  }
}

function signaturesMatch(actual: string, expected: string): boolean {
  const left = Buffer.from(actual)
  const right = Buffer.from(expected)
  return left.length === right.length && timingSafeEqual(left, right)
}

function httpsHost(value: unknown): URL | null {
  if (typeof value !== 'string' || value.length === 0 || value.length > 200) {
    return null
  }
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password || url.port) {
      return null
    }
    return url
  }
  catch {
    return null
  }
}

function audienceMatches(value: unknown, clientId: string): boolean {
  const audiences = Array.isArray(value) ? value : [value]
  return audiences.some(item => item === clientId)
}

/**
 * Validates a Shopify Admin session token. The signature key is the app client secret.
 * A customer-account token is signed by a different key and fails closed.
 */
export function verifyShopifySessionToken(token: string, input: {
  secret: string
  clientId: string
  storeDomain: string
  now: number
}): SessionTokenResult {
  const parts = token.split('.')
  if (parts.length !== 3 || parts.some(part => part.length === 0)) {
    return { ok: false, reason: 'malformed' }
  }
  const [encodedHeader, encodedPayload, signature] = parts as [string, string, string]
  const headerJson = decodeSegment(encodedHeader)
  const payloadJson = decodeSegment(encodedPayload)
  if (!headerJson || !payloadJson || !JWT_SEGMENT.test(signature)) {
    return { ok: false, reason: 'malformed' }
  }
  let header: unknown
  let payload: unknown
  try {
    header = JSON.parse(headerJson)
    payload = JSON.parse(payloadJson)
  }
  catch {
    return { ok: false, reason: 'malformed' }
  }
  if (!header || typeof header !== 'object' || (header as { alg?: unknown }).alg !== 'HS256') {
    return { ok: false, reason: 'malformed' }
  }
  const expected = createHmac('sha256', input.secret).update(`${encodedHeader}.${encodedPayload}`).digest('base64url')
  if (!signaturesMatch(signature, expected)) {
    return { ok: false, reason: 'signature' }
  }
  if (!payload || typeof payload !== 'object') {
    return { ok: false, reason: 'malformed' }
  }
  const record = payload as Record<string, unknown>
  if (typeof record.exp !== 'number' || typeof record.nbf !== 'number' || typeof record.sub !== 'string' || record.sub.length === 0) {
    return { ok: false, reason: 'malformed' }
  }
  if (record.exp <= input.now) {
    return { ok: false, reason: 'expired' }
  }
  if (record.nbf > input.now) {
    return { ok: false, reason: 'not-yet-valid' }
  }
  if (!audienceMatches(record.aud, input.clientId)) {
    return { ok: false, reason: 'audience' }
  }
  const issuer = httpsHost(record.iss)
  const destination = httpsHost(record.dest)
  if (!issuer || issuer.hostname !== input.storeDomain || issuer.pathname !== '/admin') {
    return { ok: false, reason: issuer?.hostname && issuer.hostname !== input.storeDomain ? 'store' : 'issuer' }
  }
  if (!destination || destination.hostname !== input.storeDomain || destination.pathname !== '/') {
    return { ok: false, reason: destination?.hostname && destination.hostname !== input.storeDomain ? 'store' : 'destination' }
  }
  if (input.storeDomain !== DEVELOPMENT_STORE_DOMAIN) {
    return { ok: false, reason: 'store' }
  }
  return {
    ok: true,
    claims: {
      sub: record.sub,
      aud: input.clientId,
      iss: issuer.origin + issuer.pathname,
      dest: destination.origin + destination.pathname,
      shop: input.storeDomain,
      exp: record.exp,
      nbf: record.nbf,
    },
  }
}

export interface DeskReviewer {
  id: string
  email: string
  name: string
  accountOwner: boolean
}

export function readOnlineTokenReviewer(value: unknown): DeskReviewer | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const associated = (value as { associated_user?: unknown }).associated_user
  if (!associated || typeof associated !== 'object') {
    return null
  }
  const user = associated as Record<string, unknown>
  const id = typeof user.id === 'number' && Number.isSafeInteger(user.id) ? String(user.id) : null
  const email = typeof user.email === 'string' && user.email.includes('@') ? user.email : null
  const first = typeof user.first_name === 'string' ? user.first_name.trim() : ''
  const last = typeof user.last_name === 'string' ? user.last_name.trim() : ''
  const name = `${first} ${last}`.trim()
  if (!id || !email || name.length === 0) {
    return null
  }
  return {
    id,
    email,
    name,
    accountOwner: user.account_owner === true,
  }
}
