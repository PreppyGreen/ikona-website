import { createSign, generateKeyPairSync } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { classifyCache } from '../../shared/cache/policy'
import { accountCookieAttributes } from '../../server/utils/account-response'
import { displayCustomerId, endCustomerSession, mapCustomerProfile, refreshCustomerSession } from '../../server/services/shopify/customer-account'
import { accountDevUiEnabled, loginReturnPath, safeReturnPath, verifyIdToken } from '../../shared/shopify/oauth'
import { decryptPayload, encryptPayload, loginCookies, readLoginTransaction, sessionCookieSizes, sessionFitsHeaderBudget } from '../../shared/shopify/session'
import { BROWSER_COOKIE_LIMIT_BYTES, SESSION_COOKIE_BUDGET_BYTES, SHOPIFY_API_VERSION } from '../../shared/shopify/version'
import type { CustomerProfileQuery } from '../../shared/shopify/types'

const domain = 'ikona-dev.myshopify.com'
const sessionKey = '0123456789abcdef0123456789abcdef'
const env = {
  NUXT_SHOPIFY_STORE_DOMAIN: domain,
  NUXT_SHOPIFY_STOREFRONT_PRIVATE_TOKEN: 'storefront-private-token-value',
  NUXT_SHOPIFY_ADMIN_CLIENT_ID: 'admin-client-id',
  NUXT_SHOPIFY_ADMIN_CLIENT_SECRET: 'admin-client-secret-value',
  NUXT_SHOPIFY_CUSTOMER_CLIENT_ID: 'customer-client-id',
  NUXT_SHOPIFY_SESSION_KEY: sessionKey,
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

function signedToken(payload: object, privateKey: ReturnType<typeof generateKeyPairSync>['privateKey']): string {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const header = encode({ alg: 'RS256', kid: 'test-key' })
  const body = encode(payload)
  const signer = createSign('RSA-SHA256')
  signer.update(`${header}.${body}`)
  return `${header}.${body}.${signer.sign(privateKey).toString('base64url')}`
}

function keyPair() {
  const pair = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const jwk = pair.publicKey.export({ format: 'jwk' }) as { kid?: string, kty?: string, [property: string]: unknown }
  jwk.kid = 'test-key'
  jwk.kty = 'RSA'
  return { ...pair, jwk }
}

describe('customer account authentication', () => {
  const keys = keyPair()
  const claims = { nonce: 'nonce-value', iss: `https://${domain}`, aud: 'customer-client-id', exp: Math.floor(Date.now() / 1000) + 600 }

  it('verifies signature, issuer, audience, expiry, and nonce', () => {
    const token = signedToken(claims, keys.privateKey)
    expect(verifyIdToken({ idToken: token, keys: [keys.jwk], issuer: claims.iss, audience: claims.aud, nonce: claims.nonce }).ok).toBe(true)
    expect(verifyIdToken({ idToken: token, keys: [keys.jwk], issuer: 'https://evil.example', audience: claims.aud, nonce: claims.nonce })).toMatchObject({ ok: false, reason: 'issuer' })
    expect(verifyIdToken({ idToken: token, keys: [keys.jwk], issuer: claims.iss, audience: 'other-client', nonce: claims.nonce })).toMatchObject({ ok: false, reason: 'audience' })
    expect(verifyIdToken({ idToken: token, keys: [keys.jwk], issuer: claims.iss, audience: claims.aud, nonce: 'other-nonce' })).toMatchObject({ ok: false, reason: 'nonce' })
    const expired = signedToken({ ...claims, exp: Math.floor(Date.now() / 1000) - 120 }, keys.privateKey)
    expect(verifyIdToken({ idToken: expired, keys: [keys.jwk], issuer: claims.iss, audience: claims.aud, nonce: claims.nonce })).toMatchObject({ ok: false, reason: 'expiry' })
    expect(verifyIdToken({ idToken: `aaa.bbb.ccc`, keys: [keys.jwk], issuer: claims.iss, audience: claims.aud, nonce: claims.nonce }).ok).toBe(false)
  })

  it('rejects an unsigned token even when the nonce matches', () => {
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
    const unsigned = `${encode({ alg: 'none', kid: 'test-key' })}.${encode(claims)}.signature`
    expect(verifyIdToken({ idToken: unsigned, keys: [keys.jwk], issuer: claims.iss, audience: claims.aud, nonce: claims.nonce })).toMatchObject({ ok: false, reason: 'algorithm' })
  })

  it('keeps the development account page disabled in production', () => {
    expect(accountDevUiEnabled('production', 'true')).toBe(false)
    expect(accountDevUiEnabled('local', 'true')).toBe(true)
    expect(accountDevUiEnabled('local', 'false')).toBe(false)
    expect(safeReturnPath('/account/dev', false)).toBe('/')
    expect(safeReturnPath('/account/dev', true)).toBe('/account/dev')
    expect(safeReturnPath('https://evil.example', true)).toBe('/')
    expect(safeReturnPath('/products/genius-weft?shade=espresso&length=20', false)).toBe('/products/genius-weft?shade=espresso&length=20')
    expect(loginReturnPath('/products/genius-weft?length=20', {}, false)).toBe('/products/genius-weft?length=20')
    expect(loginReturnPath('/products/genius-weft', { length: '20', next: 'https://evil.example' }, false)).toBe('/products/genius-weft?length=20')
    expect(loginReturnPath('/account', { length: '20' }, false)).toBe('/account')
    expect(safeReturnPath('/collections/hair-extensions?sort=featured&page=2', false)).toBe('/collections/hair-extensions?sort=featured&page=2')
    expect(safeReturnPath('/products/genius-weft?shade=espresso&next=https://evil.example', false)).toBe('/products/genius-weft?shade=espresso')
    expect(safeReturnPath('//evil.example', false)).toBe('/')
    expect(safeReturnPath('/%2F%2Fevil.example', false)).toBe('/')
    expect(safeReturnPath('https%3A%2F%2Fevil.example', false)).toBe('/')
    expect(safeReturnPath('%2F%2Fevil.example', false)).toBe('/')
    expect(safeReturnPath('/products/%2e%2e/shop', false)).toBe('/')
    expect(safeReturnPath('/professionals', false)).toBe('/professionals')
    expect(safeReturnPath('/professionals/apply', false)).toBe('/professionals/apply')
    expect(safeReturnPath('/professionals/review', false)).toBe('/')
    expect(safeReturnPath('/account', false)).toBe('/account')
    expect(safeReturnPath('/account/orders', false)).toBe('/account/orders')
    expect(safeReturnPath('/account/addresses', false)).toBe('/account/addresses')
    expect(safeReturnPath('/account/orders/1001', false)).toBe('/account/orders/1001')
    expect(safeReturnPath('/account/orders/gid%3A%2F%2Fshopify%2FOrder%2F1', false)).toBe('/')
    expect(safeReturnPath('/account/dev', false)).toBe('/')
    expect(safeReturnPath('/products/not-a-product?shade=espresso', false)).toBe('/')
    expect(safeReturnPath('/%', false)).toBe('/')
    expect(safeReturnPath('/\\evil.example', false)).toBe('/')
    const productReturn = '/products/genius-weft?shade=shade-001&length=20'
    const stored = loginCookies({ state: 'state-value', verifier: 'a'.repeat(43), nonce: 'nonce-value', returnPath: productReturn }, sessionKey)
    expect(readLoginTransaction('state-value', stored[1]?.value, sessionKey)?.returnPath).toBe(productReturn)
    expect(readLoginTransaction('state-value', stored[1]?.value, sessionKey, false)?.returnPath).toBe(productReturn)
    const devReturn = loginCookies({ state: 'state-value', verifier: 'a'.repeat(43), nonce: 'nonce-value', returnPath: '/account/dev' }, sessionKey)
    expect(readLoginTransaction('state-value', devReturn[1]?.value, sessionKey, false)?.returnPath).toBe('/')
    expect(readLoginTransaction('state-value', devReturn[1]?.value, sessionKey, true)?.returnPath).toBe('/account/dev')
    const external = loginCookies({ state: 'state-value', verifier: 'a'.repeat(43), nonce: 'nonce-value', returnPath: 'https://evil.example' }, sessionKey)
    expect(readLoginTransaction('state-value', external[1]?.value, sessionKey, true)?.returnPath).toBe('/')
  })

  it('maps the customer profile without using an ID token claim', () => {
    const data: CustomerProfileQuery = {
      customer: {
        id: 'gid://shopify/Customer/987654321',
        firstName: 'Ava',
        lastName: 'Stone',
        emailAddress: { emailAddress: 'ava@example.com' },
        addresses: { nodes: [{ id: 'gid://shopify/CustomerAddress/1' }] },
        orders: { nodes: [] },
      },
    }
    expect(mapCustomerProfile(data)).toEqual({
      label: 'Customer ending 4321',
      firstName: 'Ava',
      lastName: 'Stone',
      email: 'ava@example.com',
      addressCount: 1,
      orderCount: 0,
    })
    expect(displayCustomerId('gid://shopify/Customer/987654321')).toBe('Customer ending 4321')
    expect(JSON.stringify(mapCustomerProfile(data))).not.toContain('gid://shopify/Customer/987654321')
  })

  it('refreshes an expired session and rejects a tampered cookie', async () => {
    const expired = encryptPayload({ accessToken: 'old-access-token-value', expiresAt: Date.now() - 1000, graphqlUrl: `https://${domain}/customer/api/${SHOPIFY_API_VERSION}/graphql` }, sessionKey)
    const refresh = encryptPayload('refresh-token-value', sessionKey)
    const idToken = encryptPayload('id-token-value', sessionKey)
    const customer = encryptPayload('gid://shopify/Customer/1', sessionKey)
    const responses = [
      jsonResponse({
        issuer: `https://${domain}`,
        authorization_endpoint: `https://${domain}/authentication/oauth/authorize`,
        token_endpoint: `https://${domain}/authentication/oauth/token`,
        end_session_endpoint: `https://${domain}/authentication/logout`,
        jwks_uri: `https://${domain}/.well-known/jwks.json`,
      }),
      jsonResponse({ access_token: 'new-access-token-value', expires_in: 3600, id_token: 'new-id-token', refresh_token: 'new-refresh-token' }),
      jsonResponse({ data: { customer: { id: 'gid://shopify/Customer/1', emailAddress: { emailAddress: 'ava@example.com' } } } }),
    ]
    const result = await refreshCustomerSession({
      env,
      siteUrl: 'https://ikonahair.com',
      cookies: { session: expired, refresh, idToken, customer },
      fetchImpl: async () => responses.shift() ?? jsonResponse({}),
    })
    expect(result.status).toBe(200)
    expect(result.body.status).toBe('signed-in')
    expect(result.body.accessTokenRotated).toBe(true)
    expect(result.body.refreshTokenRotated).toBe(true)
    expect(JSON.stringify(result.body)).not.toContain('new-access-token-value')
    expect(JSON.stringify(result.body)).not.toContain('ava@example.com')
    expect(result.cookies.length).toBeGreaterThan(0)
    expect(decryptPayload(expired.slice(0, -2) + 'aa', sessionKey)).toBeNull()
    const invalid = await refreshCustomerSession({
      env,
      siteUrl: 'https://ikonahair.com',
      cookies: { session: 'not-a-session', idToken: 'not-a-token' },
    })
    expect(invalid.status).toBe(401)
    expect(invalid.body.status).toBe('signed-out')
    expect(invalid.cookies.length).toBeGreaterThan(0)
    expect(invalid.cookies.every(cookie => cookie.maxAge === 0)).toBe(true)
  })

  it('refreshes one expired session once when two requests overlap', async () => {
    const expired = encryptPayload({ accessToken: 'old-access-token-value', expiresAt: Date.now() - 1000, graphqlUrl: `https://${domain}/customer/api/${SHOPIFY_API_VERSION}/graphql` }, sessionKey)
    const refresh = encryptPayload('refresh-token-value', sessionKey)
    const idToken = encryptPayload('id-token-value', sessionKey)
    const customer = encryptPayload('gid://shopify/Customer/1', sessionKey)
    let tokenCalls = 0
    const fetchImpl: typeof fetch = async (url) => {
      const href = String(url)
      if (href.includes('openid-configuration')) {
        return jsonResponse({
          issuer: `https://${domain}`,
          authorization_endpoint: `https://${domain}/authentication/oauth/authorize`,
          token_endpoint: `https://${domain}/authentication/oauth/token`,
          end_session_endpoint: `https://${domain}/authentication/logout`,
          jwks_uri: `https://${domain}/.well-known/jwks.json`,
        })
      }
      if (href.includes('/oauth/token')) {
        tokenCalls += 1
        await new Promise(resolve => setTimeout(resolve, 20))
        return jsonResponse({ access_token: 'new-access-token-value', expires_in: 3600, id_token: 'new-id-token', refresh_token: 'new-refresh-token' })
      }
      return jsonResponse({ data: { customer: { id: 'gid://shopify/Customer/1', emailAddress: { emailAddress: 'ava@example.com' } } } })
    }
    const cookies = { session: expired, refresh, idToken, customer }
    const [first, second] = await Promise.all([
      refreshCustomerSession({ env, siteUrl: 'https://ikonahair.com', cookies, fetchImpl }),
      refreshCustomerSession({ env, siteUrl: 'https://ikonahair.com', cookies, fetchImpl }),
    ])
    expect(tokenCalls).toBe(1)
    expect(first.body.status).toBe('signed-in')
    expect(second.body.status).toBe('signed-in')
    expect(JSON.stringify([first.body, second.body])).not.toContain('new-access-token-value')
  })

  it('clears cookies on logout and does not put the ID token in the response body', async () => {
    const idToken = 'logout-id-token-value'
    const result = await endCustomerSession({
      env,
      siteUrl: 'https://ikonahair.com',
      idTokenCookie: encryptPayload(idToken, sessionKey),
      fetchImpl: async () => jsonResponse({
        issuer: `https://${domain}`,
        authorization_endpoint: `https://${domain}/authentication/oauth/authorize`,
        token_endpoint: `https://${domain}/authentication/oauth/token`,
        end_session_endpoint: `https://${domain}/authentication/logout`,
        jwks_uri: `https://${domain}/.well-known/jwks.json`,
      }),
    })
    expect(result.status).toBe(302)
    expect(result.redirect?.startsWith(`https://${domain}/authentication/logout`)).toBe(true)
    expect(JSON.stringify(result.body)).not.toContain(idToken)
    expect(result.cookies.every(cookie => cookie.maxAge === 0)).toBe(true)
    expect(result.cookies.some(cookie => cookie.name === 'ikona_session')).toBe(true)
    expect(result.cookies.some(cookie => cookie.name === 'ikona_basket')).toBe(false)
  })

  it('uses HttpOnly Secure SameSite cookies and keeps account pages private', () => {
    expect(accountCookieAttributes('https://ikonahair.com')).toEqual({ httpOnly: true, secure: true, sameSite: 'lax', path: '/' })
    expect(accountCookieAttributes('http://127.0.0.1:3000').secure).toBe(false)
    expect(classifyCache({ path: '/account/dev' }).cacheControl).toBe('private, no-store')
    expect(classifyCache({ path: '/account/dev-status' }).scope).toBe('private')
    expect(classifyCache({ path: '/account/refresh' }).scope).toBe('private')
  })

  it('measures encrypted cookies against the browser and API Gateway limits', () => {
    const cookies = [
      { name: 'ikona_session', value: encryptPayload({ accessToken: 'a'.repeat(1500), expiresAt: Date.now() + 3600_000, graphqlUrl: `https://${domain}/customer/api/${SHOPIFY_API_VERSION}/graphql` }, sessionKey), maxAge: 3600 },
      { name: 'ikona_id_token', value: encryptPayload('b'.repeat(1800), sessionKey), maxAge: 3600 },
      { name: 'ikona_customer', value: encryptPayload('gid://shopify/Customer/1', sessionKey), maxAge: 3600 },
      { name: 'ikona_refresh', value: encryptPayload('c'.repeat(1500), sessionKey), maxAge: 3600 },
    ]
    const sizes = sessionCookieSizes(cookies)
    expect(sizes.every(cookie => cookie.withinBrowserLimit)).toBe(true)
    expect(sizes.every(cookie => cookie.bytes <= BROWSER_COOKIE_LIMIT_BYTES)).toBe(true)
    expect(sessionFitsHeaderBudget(cookies).fits).toBe(true)
    expect(sessionFitsHeaderBudget(cookies).limit).toBe(SESSION_COOKIE_BUDGET_BYTES)
  })
})
