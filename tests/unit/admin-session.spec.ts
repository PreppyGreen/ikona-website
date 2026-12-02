import { createHmac } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { readOnlineTokenReviewer, verifyShopifySessionToken } from '../../shared/shopify/admin-session'
import { DEVELOPMENT_STORE_DOMAIN } from '../../shared/shopify/catalogue-provision'

const secret = 'desk-test-secret'
const clientId = 'desk-client'
const now = 1_700_000_000

function token(payload: Record<string, unknown>, key = secret) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const signature = createHmac('sha256', key).update(`${header}.${body}`).digest('base64url')
  return `${header}.${body}.${signature}`
}

function claims(overrides: Record<string, unknown> = {}) {
  return {
    sub: 'staff-1',
    aud: clientId,
    iss: `https://${DEVELOPMENT_STORE_DOMAIN}/admin`,
    dest: `https://${DEVELOPMENT_STORE_DOMAIN}/`,
    exp: now + 60,
    nbf: now - 5,
    ...overrides,
  }
}

describe('Shopify Admin session tokens', () => {
  it('accepts a development-store token signed with the app secret', () => {
    const result = verifyShopifySessionToken(token(claims()), { secret, clientId, storeDomain: DEVELOPMENT_STORE_DOMAIN, now })
    expect(result.ok).toBe(true)
  })

  it('rejects a customer session, a bad signature, expiry, and another store', () => {
    expect(verifyShopifySessionToken('customer-account-token', { secret, clientId, storeDomain: DEVELOPMENT_STORE_DOMAIN, now }).ok).toBe(false)
    expect(verifyShopifySessionToken(token(claims(), 'other-secret'), { secret, clientId, storeDomain: DEVELOPMENT_STORE_DOMAIN, now })).toMatchObject({ ok: false, reason: 'signature' })
    expect(verifyShopifySessionToken(token(claims({ exp: now - 1 })), { secret, clientId, storeDomain: DEVELOPMENT_STORE_DOMAIN, now })).toMatchObject({ ok: false, reason: 'expired' })
    expect(verifyShopifySessionToken(token(claims({ nbf: now + 30 })), { secret, clientId, storeDomain: DEVELOPMENT_STORE_DOMAIN, now })).toMatchObject({ ok: false, reason: 'not-yet-valid' })
    expect(verifyShopifySessionToken(token(claims({ aud: 'another-app' })), { secret, clientId, storeDomain: DEVELOPMENT_STORE_DOMAIN, now })).toMatchObject({ ok: false, reason: 'audience' })
    expect(verifyShopifySessionToken(token(claims({ dest: 'https://ikona-hair.myshopify.com/' })), { secret, clientId, storeDomain: DEVELOPMENT_STORE_DOMAIN, now })).toMatchObject({ ok: false, reason: 'store' })
    expect(verifyShopifySessionToken('not-a-jwt', { secret, clientId, storeDomain: DEVELOPMENT_STORE_DOMAIN, now }).ok).toBe(false)
  })

  it('requires the online token exchange to identify the reviewer', () => {
    expect(readOnlineTokenReviewer({ access_token: 'offline' })).toBeNull()
    expect(readOnlineTokenReviewer({
      access_token: 'online',
      associated_user: { id: 42, first_name: 'Alex', last_name: 'Director', email: 'alex@example.com', account_owner: true },
    })).toEqual({ id: '42', email: 'alex@example.com', name: 'Alex Director', accountOwner: true })
  })
})
