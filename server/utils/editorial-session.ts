import { createHmac, timingSafeEqual } from 'node:crypto'
import type { H3Event } from 'h3'
import { editorialEditors } from '../../shared/editorial/access'

export const EDITORIAL_COOKIE = 'ikona_editorial'
const MAX_AGE = 60 * 60 * 8

function sign(email: string, expiry: number, key: string): string {
  return createHmac('sha256', key).update(`${email}|${expiry}`).digest('base64url')
}

export function editorialSessionKey(): string {
  return String(useRuntimeConfig().shopifySessionKey ?? '')
}

export function issueEditorialSession(email: string, key: string, now = Date.now()): string | null {
  if (key.length < 32 || !email) {
    return null
  }
  const expiry = Math.floor(now / 1000) + MAX_AGE
  const normalised = email.trim().toLowerCase()
  return `${expiry}.${sign(normalised, expiry, key)}.${normalised}`
}

export function readEditorialSession(token: string | undefined, key: string, now = Date.now()): string | null {
  if (!token || key.length < 32) {
    return null
  }
  const first = token.indexOf('.')
  const second = token.indexOf('.', first + 1)
  if (first < 1 || second < 0) {
    return null
  }
  const expiry = Number(token.slice(0, first))
  const signature = token.slice(first + 1, second)
  const email = token.slice(second + 1)
  if (!email || !signature || !Number.isFinite(expiry) || expiry * 1000 <= now) {
    return null
  }
  const expected = sign(email, expiry, key)
  const actualBuffer = Buffer.from(signature)
  const expectedBuffer = Buffer.from(expected)
  if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) {
    return null
  }
  return email
}

export function editorialSessionEmail(event: H3Event): string | null {
  const editors = editorialEditors(String(useRuntimeConfig().editorialEditors ?? ''))
  const email = readEditorialSession(getCookie(event, EDITORIAL_COOKIE), editorialSessionKey())
  return email && editors.includes(email) ? email : null
}
