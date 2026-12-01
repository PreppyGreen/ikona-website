import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { BASKET_COOKIE_NAME, SESSION_COOKIE_NAMES } from '../cache/policy.ts'
import { safeReturnPath } from './oauth.ts'
import { BROWSER_COOKIE_LIMIT_BYTES, SESSION_COOKIE_BUDGET_BYTES } from './version.ts'

const SESSION_COOKIE = 'ikona_session'
const REFRESH_COOKIE = 'ikona_refresh'
const ID_TOKEN_COOKIE = 'ikona_id_token'
const CUSTOMER_COOKIE = 'ikona_customer'
const STATE_COOKIE = 'ikona_oauth_state'
const PKCE_COOKIE = 'ikona_pkce'

export interface LoginTransaction {
  state: string
  verifier: string
  nonce: string
  returnPath: string
}

export interface CustomerSession {
  accessToken: string
  refreshToken: string | null
  idToken: string
  expiresAt: number
  customerId: string | null
  graphqlUrl: string
}

export interface PlannedCookie {
  name: string
  value: string
  maxAge: number
}

function keyFor(material: string): Buffer {
  return createHash('sha256').update(material).digest()
}

export function encryptPayload(payload: unknown, keyMaterial: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', keyFor(keyMaterial), iv)
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return Buffer.concat([iv, tag, ciphertext]).toString('base64url')
}

export function decryptPayload<T>(value: string, keyMaterial: string): T | null {
  try {
    const buffer = Buffer.from(value, 'base64url')
    const iv = buffer.subarray(0, 12)
    const tag = buffer.subarray(12, 28)
    const ciphertext = buffer.subarray(28)
    const decipher = createDecipheriv('aes-256-gcm', keyFor(keyMaterial), iv)
    decipher.setAuthTag(tag)
    const json = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8')
    return JSON.parse(json) as T
  }
  catch {
    return null
  }
}

export function loginCookies(transaction: LoginTransaction, keyMaterial: string): PlannedCookie[] {
  return [
    { name: STATE_COOKIE, value: transaction.state, maxAge: 600 },
    { name: PKCE_COOKIE, value: encryptPayload({ verifier: transaction.verifier, nonce: transaction.nonce, returnPath: transaction.returnPath }, keyMaterial), maxAge: 600 },
  ]
}

export function readLoginTransaction(state: string | undefined, pkce: string | undefined, keyMaterial: string, devUi = false): LoginTransaction | null {
  if (!state || !pkce) {
    return null
  }
  const stored = decryptPayload<{ verifier?: unknown, nonce?: unknown, returnPath?: unknown }>(pkce, keyMaterial)
  if (!stored || typeof stored.verifier !== 'string' || typeof stored.nonce !== 'string') {
    return null
  }
  return {
    state,
    verifier: stored.verifier,
    nonce: stored.nonce,
    returnPath: safeReturnPath(typeof stored.returnPath === 'string' ? stored.returnPath : undefined, devUi),
  }
}

export function sessionCookies(session: CustomerSession, keyMaterial: string): PlannedCookie[] {
  const maxAge = Math.max(0, Math.floor((session.expiresAt - Date.now()) / 1000))
  const cookies: PlannedCookie[] = [
    { name: SESSION_COOKIE, value: encryptPayload({ accessToken: session.accessToken, expiresAt: session.expiresAt, graphqlUrl: session.graphqlUrl }, keyMaterial), maxAge },
    { name: ID_TOKEN_COOKIE, value: encryptPayload(session.idToken, keyMaterial), maxAge },
    { name: CUSTOMER_COOKIE, value: encryptPayload(session.customerId, keyMaterial), maxAge },
  ]
  if (session.refreshToken) {
    cookies.push({ name: REFRESH_COOKIE, value: encryptPayload(session.refreshToken, keyMaterial), maxAge: 60 * 60 * 24 * 30 })
  }
  return cookies
}

export function clearedAuthCookies(): PlannedCookie[] {
  return SESSION_COOKIE_NAMES
    .filter(name => name !== 'ikona_preview' && name !== BASKET_COOKIE_NAME)
    .map(name => ({ name, value: '', maxAge: 0 }))
}

export function cookieHeaderBytes(cookies: PlannedCookie[]): number {
  const header = cookies.filter(cookie => cookie.maxAge > 0).map(cookie => `${cookie.name}=${cookie.value}`).join('; ')
  return Buffer.byteLength(`cookie: ${header}`, 'utf8')
}

export function sessionFitsHeaderBudget(cookies: PlannedCookie[]): { bytes: number, limit: number, fits: boolean } {
  const bytes = cookieHeaderBytes(cookies)
  return { bytes, limit: SESSION_COOKIE_BUDGET_BYTES, fits: bytes <= SESSION_COOKIE_BUDGET_BYTES }
}

export function sessionCookieSizes(cookies: PlannedCookie[]): { name: string, bytes: number, withinBrowserLimit: boolean }[] {
  return cookies.filter(cookie => cookie.maxAge > 0).map(cookie => {
    const bytes = Buffer.byteLength(`${cookie.name}=${cookie.value}`, 'utf8')
    return { name: cookie.name, bytes, withinBrowserLimit: bytes <= BROWSER_COOKIE_LIMIT_BYTES }
  })
}

export function readCustomerSession(cookies: {
  session?: string
  refresh?: string
  idToken?: string
  customer?: string
}, keyMaterial: string): CustomerSession | null {
  if (!cookies.session || !cookies.idToken) {
    return null
  }
  const session = decryptPayload<{ accessToken?: unknown, expiresAt?: unknown, graphqlUrl?: unknown }>(cookies.session, keyMaterial)
  const idToken = decryptPayload<unknown>(cookies.idToken, keyMaterial)
  if (!session || typeof session.accessToken !== 'string' || typeof session.expiresAt !== 'number' || typeof session.graphqlUrl !== 'string' || typeof idToken !== 'string') {
    return null
  }
  const refreshToken = cookies.refresh ? decryptPayload<unknown>(cookies.refresh, keyMaterial) : null
  const customerId = cookies.customer ? decryptPayload<unknown>(cookies.customer, keyMaterial) : null
  return {
    accessToken: session.accessToken,
    refreshToken: typeof refreshToken === 'string' ? refreshToken : null,
    idToken,
    expiresAt: session.expiresAt,
    customerId: typeof customerId === 'string' ? customerId : null,
    graphqlUrl: session.graphqlUrl,
  }
}
