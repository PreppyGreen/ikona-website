import { createHash, createSign, generateKeyPairSync } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { mapCollection, mapProduct } from '../../shared/shopify/catalogue'
import { mapCart } from '../../shared/shopify/basket'
import { adminGraphql, ADMIN_TOKEN_REFRESH_MARGIN_MS, clearAdminTokenCache, getAdminAccessToken } from '../../shared/shopify/admin-token'
import { adminRequest, discoverOpenId, storefrontRequest } from '../../shared/shopify/clients'
import { shopifyReadiness } from '../../shared/shopify/config'
import { PRODUCT_BY_HANDLE } from '../../shared/shopify/documents'
import { ShopifyNotConfiguredError, ShopifyRequestError } from '../../shared/shopify/errors'
import { validateDevelopmentStore } from '../../shared/shopify/live'
import {
  assessCallback,
  authorizationCodeBody,
  callbackIssuerMatches,
  codeChallengeS256,
  nonceMatches,
  refreshTokenBody,
} from '../../shared/shopify/oauth'
import { percentageDifference, priceForAudience, publicationForPrice, tradePriceIsIsolated } from '../../shared/shopify/pricing'
import { classifyCache } from '../../shared/cache/policy'
import { encryptPayload, loginCookies, sessionCookies, sessionFitsHeaderBudget } from '../../shared/shopify/session'
import type { CartPayload, CollectionQuery, ProductQuery } from '../../shared/shopify/types'
import { isPinnedCustomerGraphqlUrl } from '../../shared/shopify/endpoints'
import { queryStorefront } from '../../server/services/shopify/storefront'
import { completeCustomerLogin } from '../../server/services/shopify/customer-account'
import { SHOPIFY_API_VERSION } from '../../shared/shopify/version'

const domain = 'ikona-dev.myshopify.com'
const storefrontToken = 'storefront-private-token-value'
const adminToken = 'shpat_admin_token_value_123456'
const adminClientId = 'admin-client-id'
const adminClientSecret = 'admin-client-secret-value'
const sessionKey = '0123456789abcdef0123456789abcdef'
const env = {
  NUXT_SHOPIFY_STORE_DOMAIN: `https://${domain}/admin`,
  NUXT_SHOPIFY_STOREFRONT_PRIVATE_TOKEN: storefrontToken,
  NUXT_SHOPIFY_ADMIN_CLIENT_ID: adminClientId,
  NUXT_SHOPIFY_ADMIN_CLIENT_SECRET: adminClientSecret,
  NUXT_SHOPIFY_CUSTOMER_CLIENT_ID: 'customer-client-id',
  NUXT_SHOPIFY_SESSION_KEY: sessionKey,
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'x-request-id': 'req-1' },
  })
}

function jwt(payload: object): string {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  return `${encode({ alg: 'none' })}.${encode(payload)}.signature`
}

const productFixture: ProductQuery = {
  product: {
    id: 'gid://shopify/Product/1',
    title: 'Fixture',
    handle: 'fixture',
    description: 'Fixture copy',
    featuredImage: { url: 'https://cdn.shopify.com/fixture.jpg', altText: 'Fixture' },
    options: [
      { name: 'Shade', values: ['Ash'] },
      { name: 'Length', values: ['20 inch'] },
    ],
    priceRange: { minVariantPrice: { amount: '100.00', currencyCode: 'GBP' } },
    metafields: [{ namespace: 'custom', key: 'method', value: 'weft', type: 'single_line_text_field' }, null],
    variants: {
      pageInfo: { hasNextPage: false },
      nodes: [{
        id: 'gid://shopify/ProductVariant/1',
        title: 'Ash / 20 inch',
        sku: null,
        availableForSale: true,
        quantityAvailable: 2,
        selectedOptions: [
          { name: 'Shade', value: 'Ash' },
          { name: 'Length', value: '20 inch' },
        ],
        price: { amount: '100.00', currencyCode: 'GBP' },
        image: { url: 'https://cdn.shopify.com/variant.jpg', altText: null },
      }],
    },
  },
}

describe('Shopify development-store boundary', () => {
  it('does not call Shopify or claim success when credentials are missing', async () => {
    let called = false
    const report = await validateDevelopmentStore({}, async () => {
      called = true
      return jsonResponse({})
    })
    expect(called).toBe(false)
    expect(report.source).toBe('not-called')
    expect(report.complete).toBe(false)
    expect(report.apiVersion).toBe(SHOPIFY_API_VERSION)
    expect(report.capabilities.growProductionConfirmed).toBe(false)
    expect(report.missing).toContain('NUXT_SHOPIFY_STORE_DOMAIN')
  })

  it('keeps a stubbed response out of the live result', async () => {
    clearAdminTokenCache()
    const report = await validateDevelopmentStore({
      ...env,
      NUXT_SHOPIFY_PRODUCT_HANDLE: 'fixture',
    }, async () => jsonResponse({ errors: [{ message: `denied ${storefrontToken}` }] }, 401))
    expect(report.source).toBe('injected-client')
    expect(report.complete).toBe(false)
    expect(report.checks.find(item => item.name === 'customer-login')?.status).toBe('not-run')
    expect(report.checks.find(item => item.name === 'professional-pricing')?.status).toBe('not-run')
    const product = report.checks.find(item => item.name === 'catalogue-product')
    expect(product?.status).toBe('failed')
    expect(product?.detail).toContain('Authentication failed')
    expect(product?.detail).not.toContain(storefrontToken)
    expect(report.checks.find(item => item.name === 'storefront-authentication')?.status).toBe('failed')
    expect(report.checks.find(item => item.name === 'admin-authentication')?.status).toBe('failed')
    expect(report.checks.find(item => item.name === 'company-administration')?.status).toBe('not-run')
    expect(JSON.stringify(report)).not.toContain(adminClientSecret)
    expect(JSON.stringify(report)).not.toContain(adminToken)
  })

  it('keeps missing catalogue data separate from a successful read', async () => {
    clearAdminTokenCache()
    const fetchImpl: typeof fetch = async (url, init) => {
      const target = String(url)
      if (target.endsWith('/admin/oauth/access_token')) {
        return jsonResponse({ access_token: adminToken, expires_in: 3600 })
      }
      if (target.endsWith('/.well-known/openid-configuration')) {
        return jsonResponse({
          issuer: `https://${domain}`,
          authorization_endpoint: `https://${domain}/authentication/oauth/authorize`,
          token_endpoint: `https://${domain}/authentication/oauth/token`,
          end_session_endpoint: `https://${domain}/authentication/logout`,
          jwks_uri: `https://${domain}/.well-known/jwks.json`,
        })
      }
      if (target.endsWith('/.well-known/customer-account-api')) {
        return jsonResponse({ graphql_api: `https://${domain}/customer/api/${SHOPIFY_API_VERSION}/graphql` })
      }
      const query = String(init?.body)
      if (query.includes('StorefrontShop')) {
        return jsonResponse({
          data: {
            shop: { paymentSettings: { currencyCode: 'GBP' } },
            localization: {
              country: { isoCode: 'GB', currency: { isoCode: 'GBP' } },
              availableCountries: [{ isoCode: 'GB' }],
            },
          },
        })
      }
      if (query.includes('AdminShop')) {
        return jsonResponse({ data: { shop: { currencyCode: 'GBP' } } })
      }
      if (query.includes('AdminAccessScopes')) {
        return jsonResponse({
          data: {
            currentAppInstallation: {
              accessScopes: ['read_products', 'read_inventory', 'read_customers', 'read_companies'].map(handle => ({ handle })),
            },
          },
        })
      }
      if (query.includes('CompanyAdministrationProbe')) {
        return jsonResponse({ data: { companies: { nodes: [] } } })
      }
      return jsonResponse({ errors: [{ message: 'unexpected query' }] }, 500)
    }
    const report = await validateDevelopmentStore(env, fetchImpl)
    expect(report.credentials).toEqual({ storefront: true, admin: true, customer: true })
    expect(report.missing).toEqual([])
    expect(report.checks.find(item => item.name === 'storefront-authentication')?.status).toBe('passed')
    expect(report.checks.find(item => item.name === 'store-currency')?.status).toBe('passed')
    expect(report.checks.find(item => item.name === 'catalogue-product')?.status).toBe('not-run')
    expect(report.checks.find(item => item.name === 'catalogue-collection')?.status).toBe('not-run')
    expect(report.checks.find(item => item.name === 'admin-authentication')?.status).toBe('passed')
    expect(report.checks.find(item => item.name === 'admin-permissions')?.status).toBe('passed')
    expect(report.checks.find(item => item.name === 'company-administration')?.status).toBe('passed')
    expect(report.checks.find(item => item.name === 'company-locations')?.status).toBe('not-run')
    expect(report.checks.find(item => item.name === 'customer-discovery')?.status).toBe('passed')
    expect(JSON.stringify(report)).not.toContain(adminToken)
    expect(JSON.stringify(report)).not.toContain(adminClientSecret)
  })

  it('names identical Admin credentials without repeating them', async () => {
    clearAdminTokenCache()
    const report = await validateDevelopmentStore({
      ...env,
      NUXT_SHOPIFY_ADMIN_CLIENT_SECRET: adminClientId,
    }, async () => jsonResponse({
      error: 'invalid_request',
      error_description: `Missing or invalid client secret ${adminClientId}`,
    }, 400))
    const admin = report.checks.find(item => item.name === 'admin-authentication')
    expect(admin?.status).toBe('failed')
    expect(admin?.detail).toContain('HTTP 400, invalid_request')
    expect(admin?.detail).toContain('Missing or invalid client secret [redacted]')
    expect(admin?.detail).toContain('same value')
    expect(admin?.detail).not.toContain(adminClientId)
  })
})

describe('Shopify clients', () => {
  it('sends the private Storefront token and the Admin token to different endpoints', async () => {
    const seen: { url: string, tokenHeader: string | null, adminHeader: string | null }[] = []
    const fetchImpl: typeof fetch = async (url, init) => {
      const headers = new Headers(init?.headers)
      seen.push({
        url: String(url),
        tokenHeader: headers.get('Shopify-Storefront-Private-Token'),
        adminHeader: headers.get('X-Shopify-Access-Token'),
      })
      return jsonResponse({ data: { companies: { nodes: [] } } })
    }
    await storefrontRequest({ storeDomain: domain, token: storefrontToken, query: '{ shop { name } }', fetchImpl })
    await adminRequest({ storeDomain: domain, token: adminToken, query: '{ shop { name } }', fetchImpl })
    expect(seen[0]?.url).toBe(`https://${domain}/api/${SHOPIFY_API_VERSION}/graphql.json`)
    expect(seen[0]?.tokenHeader).toBe(storefrontToken)
    expect(seen[0]?.adminHeader).toBeNull()
    expect(seen[1]?.url).toBe(`https://${domain}/admin/api/${SHOPIFY_API_VERSION}/graphql.json`)
    expect(seen[1]?.adminHeader).toBe(adminToken)
    expect(seen[1]?.tokenHeader).toBeNull()
  })

  it('removes tokens from GraphQL errors and times out without a network message', async () => {
    await expect(storefrontRequest({
      storeDomain: domain,
      token: storefrontToken,
      query: '{ shop { name } }',
      fetchImpl: async () => jsonResponse({ errors: [{ message: `bad ${storefrontToken} shpat_abcdefghijklmnopqrstuvwxyz` }] }),
    })).rejects.toMatchObject({
      message: 'bad [redacted] [redacted]',
      codes: ['REQUEST_FAILED'],
    })
    await expect(storefrontRequest({
      storeDomain: domain,
      token: storefrontToken,
      query: '{ shop { name } }',
      fetchImpl: async () => {
        throw Object.assign(new Error('connect ECONNREFUSED'), { name: 'TimeoutError' })
      },
    })).rejects.toMatchObject({ message: 'Shopify request timed out', codes: ['TIMEOUT'] })
  })

  it('rejects discovery endpoints that are not Shopify hosts', async () => {
    await expect(discoverOpenId(domain, async () => jsonResponse({
      authorization_endpoint: 'http://evil.example/auth',
      token_endpoint: `https://${domain}/authentication/oauth/token`,
      end_session_endpoint: `https://${domain}/authentication/logout`,
    }))).rejects.toBeInstanceOf(ShopifyRequestError)
    expect(isPinnedCustomerGraphqlUrl('https://shopify.com/customer/api/2026-07/graphql', domain)).toBe(false)
    expect(isPinnedCustomerGraphqlUrl(`https://${domain}/customer/api/${SHOPIFY_API_VERSION}/graphql`, domain)).toBe(true)
    expect(isPinnedCustomerGraphqlUrl(`https://shopify.com/110365835594/account/customer/api/${SHOPIFY_API_VERSION}/graphql`, domain)).toBe(true)
    expect(isPinnedCustomerGraphqlUrl('https://evil.example/110365835594/account/customer/api/2026-10/graphql', domain)).toBe(false)
  })

  it('fails closed before a Storefront call when the token is missing', async () => {
    await expect(queryStorefront({}, '{ shop { name } }')).rejects.toBeInstanceOf(ShopifyNotConfiguredError)
    const missing = shopifyReadiness({ NUXT_SHOPIFY_STORE_DOMAIN: domain }).missing
    expect(missing).toContain('NUXT_SHOPIFY_STOREFRONT_PRIVATE_TOKEN')
    expect(missing).toContain('NUXT_SHOPIFY_ADMIN_CLIENT_ID')
    expect(missing).toContain('NUXT_SHOPIFY_ADMIN_CLIENT_SECRET')
    expect(missing).not.toContain('NUXT_SHOPIFY_ADMIN_ACCESS_TOKEN')
  })
})

describe('Admin client credentials', () => {
  const credentials = {
    storeDomain: domain,
    clientId: adminClientId,
    clientSecret: adminClientSecret,
  }

  function tokenResponse(accessToken: string, expiresIn = 3600): Response {
    return jsonResponse({ access_token: accessToken, expires_in: expiresIn, scope: 'read_products' })
  }

  it('exchanges the client secret once and reuses the cached access token', async () => {
    clearAdminTokenCache()
    let exchanges = 0
    const fetchImpl: typeof fetch = async (url, init) => {
      const body = String(init?.body)
      expect(String(url)).toBe(`https://${domain}/admin/oauth/access_token`)
      expect(body).toContain('grant_type=client_credentials')
      expect(body).toContain(`client_id=${adminClientId}`)
      expect(String(url)).not.toContain(adminClientSecret)
      exchanges += 1
      return tokenResponse(adminToken)
    }
    const first = await getAdminAccessToken({ ...credentials, now: 0, fetchImpl })
    const second = await getAdminAccessToken({ ...credentials, now: 60_000, fetchImpl })
    expect(first).toBe(adminToken)
    expect(second).toBe(adminToken)
    expect(exchanges).toBe(1)
  })

  it('renews inside the five-minute safety margin and shares one exchange between callers', async () => {
    clearAdminTokenCache()
    let exchanges = 0
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    const fetchImpl: typeof fetch = async () => {
      exchanges += 1
      await gate
      return tokenResponse(adminToken, 3600)
    }
    await getAdminAccessToken({ ...credentials, now: 0, fetchImpl: async () => tokenResponse(adminToken, 3600) })
    const renewedAt = 3_600_000 - ADMIN_TOKEN_REFRESH_MARGIN_MS
    const first = getAdminAccessToken({ ...credentials, now: renewedAt, fetchImpl })
    const second = getAdminAccessToken({ ...credentials, now: renewedAt, fetchImpl })
    release()
    await expect(Promise.all([first, second])).resolves.toEqual([adminToken, adminToken])
    expect(exchanges).toBe(1)
  })

  it('retries one unauthorised Admin query with a new token and does not reveal secrets', async () => {
    clearAdminTokenCache()
    const secret = adminClientSecret
    const firstToken = 'shpat_firsttokenvalue123456'
    const secondToken = 'shpat_secondtokenvalue12345'
    const seen: string[] = []
    let exchanges = 0
    let queries = 0
    const fetchImpl: typeof fetch = async (url, init) => {
      if (String(url).endsWith('/admin/oauth/access_token')) {
        exchanges += 1
        expect(String(url)).not.toContain(secret)
        return tokenResponse(exchanges === 1 ? firstToken : secondToken)
      }
      queries += 1
      seen.push(new Headers(init?.headers).get('X-Shopify-Access-Token') ?? '')
      if (queries === 1) {
        return jsonResponse({ errors: [{ message: `unauthorised ${secret} ${firstToken}` }] }, 401)
      }
      return jsonResponse({ data: { companies: { nodes: [] } } })
    }
    const result = await adminGraphql<{ companies: { nodes: [] } }>({
      ...credentials,
      query: '{ companies(first: 1) { nodes { id } } }',
      fetchImpl,
    })
    expect(result.data.companies.nodes).toEqual([])
    expect(exchanges).toBe(2)
    expect(queries).toBe(2)
    expect(seen).toEqual([firstToken, secondToken])

    clearAdminTokenCache()
    let failure: unknown
    await getAdminAccessToken({
      ...credentials,
      fetchImpl: async () => jsonResponse({ error: secret, access_token: firstToken }, 401),
    }).catch((error: unknown) => {
      failure = error
    })
    expect(failure).toMatchObject({ message: 'Shopify token request failed' })
    const serialised = `${(failure as Error).message} ${JSON.stringify(failure)}`
    expect(serialised).not.toContain(secret)
    expect(serialised).not.toContain(firstToken)
  })

  it('refreshes once when the Admin API stays unauthorised', async () => {
    clearAdminTokenCache()
    let exchanges = 0
    const fetchImpl: typeof fetch = async (url) => {
      if (String(url).endsWith('/admin/oauth/access_token')) {
        exchanges += 1
        return tokenResponse(`shpat_retrytokenvalue${exchanges}234567`)
      }
      return jsonResponse({ errors: [{ message: `unauthorised ${adminClientSecret}` }] }, 401)
    }
    let failure: unknown
    await adminGraphql({
      ...credentials,
      query: '{ shop { name } }',
      fetchImpl,
    }).catch((error: unknown) => {
      failure = error
    })
    expect(exchanges).toBe(2)
    expect(failure).toMatchObject({ status: 401, message: 'unauthorised [redacted]' })
    expect(`${(failure as Error).message} ${JSON.stringify(failure)}`).not.toContain(adminClientSecret)
  })
})

describe('catalogue and basket mapping', () => {
  it('maps shade, length, metafields, imagery, inventory, and GBP from a fixture', () => {
    expect(PRODUCT_BY_HANDLE).toContain('@inContext(country: GB, language: EN)')
    const product = mapProduct(productFixture)
    expect(product?.shadeValues).toEqual(['Ash'])
    expect(product?.lengthValues).toEqual(['20 inch'])
    expect(product?.variants[0]?.quantityAvailable).toBe(2)
    expect(product?.metafields).toHaveLength(1)
    expect(product?.images).toHaveLength(2)
    expect(product?.gbp).toBe(true)
    expect(product?.variants[0]?.price).toEqual({ amount: '100.00', currencyCode: 'GBP' })
  })

  it('reads a Colour option as the shade', () => {
    const data: ProductQuery = {
      ...productFixture,
      product: productFixture.product
        ? {
            ...productFixture.product,
            options: [
              { name: 'Colour', values: ['Ash'] },
              { name: 'Length', values: ['20 inch'] },
            ],
            variants: {
              ...productFixture.product.variants,
              nodes: productFixture.product.variants.nodes.map(variant => ({
                ...variant,
                selectedOptions: [
                  { name: 'Colour', value: 'Ash' },
                  { name: 'Length', value: '20 inch' },
                ],
              })),
            },
          }
        : null,
    }
    const product = mapProduct(data)
    expect(product?.shadeValues).toEqual(['Ash'])
    expect(product?.variants[0]?.shade).toBe('Ash')
  })

  it('rejects a non-GBP collection fixture', () => {
    const data: CollectionQuery = {
      collection: {
        id: 'gid://shopify/Collection/1',
        title: 'Fixture',
        handle: 'fixture',
        description: '',
        image: null,
        products: {
          pageInfo: { hasNextPage: false },
          nodes: [{
            id: 'gid://shopify/Product/1',
            handle: 'fixture',
            title: 'Fixture',
            featuredImage: null,
            priceRange: { minVariantPrice: { amount: '10.00', currencyCode: 'USD' } },
          }],
        },
      },
    }
    expect(mapCollection(data)?.gbp).toBe(false)
  })

  it('keeps unavailable merchandise and requires an https checkout URL', () => {
    const cart: CartPayload = {
      id: 'gid://shopify/Cart/1',
      checkoutUrl: 'https://checkout.shopify.com/cart',
      totalQuantity: 1,
      cost: {
        subtotalAmount: { amount: '100.00', currencyCode: 'GBP' },
        totalAmount: { amount: '100.00', currencyCode: 'GBP' },
      },
      lines: {
        nodes: [{
          id: 'gid://shopify/CartLine/1',
          quantity: 1,
          cost: { totalAmount: { amount: '100.00', currencyCode: 'GBP' } },
          merchandise: { id: 'gid://shopify/ProductVariant/1', availableForSale: false },
        }],
      },
    }
    const basket = mapCart(cart, [{ field: ['lines'], message: 'Sold out', code: 'MERCHANDISE_OUT_OF_STOCK' }])
    expect(basket?.unavailable).toBe(true)
    expect(basket?.checkoutUrl).toMatch(/^https:\/\//)
    expect(basket?.total.amount).toBe('100.00')
    expect(mapCart({ ...cart, checkoutUrl: 'http://insecure.example' })?.checkoutUrl).toBe('')
  })
})

describe('customer authentication', () => {
  it('uses S256 PKCE and rejects a mismatched or unexpected callback', () => {
    const verifier = 'a'.repeat(43)
    expect(codeChallengeS256(verifier)).toBe(createHash('sha256').update(verifier).digest('base64url'))
    const issuer = 'https://shopify.com/authentication/1'
    const accepted = assessCallback({
      code: 'auth-code',
      state: 'expected',
      analytics_trace_id: 'trace-value',
      iss: issuer,
    }, 'expected')
    const duplicateIssuer = assessCallback({ code: 'auth-code', state: 'expected', iss: [issuer, 'https://evil.example'] }, 'expected')
    const mismatch = assessCallback({ code: 'auth-code', state: 'nope' }, 'expected')
    const missingCode = assessCallback({ state: 'expected', analytics_trace_id: 'trace-value' }, 'expected')
    const duplicateCode = assessCallback({ code: ['auth-code', 'other-code'], state: 'expected' }, 'expected')
    const duplicateState = assessCallback({ code: 'auth-code', state: ['expected', 'other-state'] }, 'expected')
    const malformedCode = assessCallback({ code: 'auth code', state: 'expected' }, 'expected')
    const malformedState = assessCallback({ code: 'auth-code', state: 'expected state' }, 'expected')
    const unexpected = assessCallback({ code: 'auth-code', state: 'expected', redirect: 'https://evil.example' }, 'expected')
    const providerError = assessCallback({
      error: 'login_required',
      error_description: 'do-not-log-this',
      error_uri: 'https://shopify.com/errors/login-required',
      state: 'expected',
      analytics_trace_id: ['trace-a', 'trace-b'],
    }, 'expected')
    expect(accepted).toEqual({ ok: true, code: 'auth-code', issuer })
    expect(JSON.stringify(accepted)).not.toContain('trace-value')
    expect(duplicateIssuer).toMatchObject({ ok: false, reason: 'unexpected-parameter' })
    expect(callbackIssuerMatches(issuer, {
      issuer,
      authorizationEndpoint: 'https://shopify.com/authentication/1/oauth/authorize',
      tokenEndpoint: 'https://shopify.com/authentication/1/oauth/token',
      endSessionEndpoint: 'https://shopify.com/authentication/1/logout',
      jwksUri: 'https://shopify.com/authentication/1/.well-known/jwks.json',
      authorizationResponseIssParameterSupported: true,
    })).toBe(true)
    expect(callbackIssuerMatches('https://evil.example', {
      issuer,
      authorizationEndpoint: 'https://shopify.com/authentication/1/oauth/authorize',
      tokenEndpoint: 'https://shopify.com/authentication/1/oauth/token',
      endSessionEndpoint: 'https://shopify.com/authentication/1/logout',
      jwksUri: 'https://shopify.com/authentication/1/.well-known/jwks.json',
      authorizationResponseIssParameterSupported: true,
    })).toBe(false)
    expect(callbackIssuerMatches(null, {
      issuer,
      authorizationEndpoint: 'https://shopify.com/authentication/1/oauth/authorize',
      tokenEndpoint: 'https://shopify.com/authentication/1/oauth/token',
      endSessionEndpoint: 'https://shopify.com/authentication/1/logout',
      jwksUri: 'https://shopify.com/authentication/1/.well-known/jwks.json',
      authorizationResponseIssParameterSupported: true,
    })).toBe(false)
    expect(mismatch).toMatchObject({ ok: false, reason: 'state' })
    expect(missingCode).toMatchObject({ ok: false, reason: 'missing-code' })
    expect(duplicateCode).toMatchObject({ ok: false, reason: 'unexpected-parameter' })
    expect(duplicateState).toMatchObject({ ok: false, reason: 'unexpected-parameter' })
    expect(malformedCode).toMatchObject({ ok: false, reason: 'unexpected-parameter' })
    expect(malformedState).toMatchObject({ ok: false, reason: 'unexpected-parameter' })
    expect(unexpected).toMatchObject({ ok: false, reason: 'unexpected-parameter' })
    expect(providerError).toEqual({ ok: false, reason: 'provider-error' })
    expect(JSON.stringify(providerError)).not.toContain('do-not-log-this')
    expect(authorizationCodeBody({
      clientId: 'customer-client-id',
      redirectUri: 'https://ikonahair.com/account/callback',
      code: 'auth-code',
      verifier,
    }).has('client_secret')).toBe(false)
    expect(refreshTokenBody('customer-client-id', 'refresh-token').get('grant_type')).toBe('refresh_token')
    expect(nonceMatches(jwt({ nonce: 'nonce-value' }), 'nonce-value')).toBe(true)
    expect(nonceMatches(jwt({ nonce: 'other' }), 'nonce-value')).toBe(false)
  })

  it('does not return the customer token or email address after a stubbed login', async () => {
    const transaction = { state: 'state-value', verifier: 'a'.repeat(43), nonce: 'nonce-value', returnPath: '/' }
    const pkce = loginCookies(transaction, sessionKey)[1]?.value ?? ''
    const accessToken = 'customer-access-token-value'
    const email = 'person@example.com'
    const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
    const jwk = publicKey.export({ format: 'jwk' })
    jwk.kid = 'test-key'
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
    const header = encode({ alg: 'RS256', kid: 'test-key' })
    const payload = encode({ nonce: 'nonce-value', iss: `https://${domain}`, aud: 'customer-client-id', exp: Math.floor(Date.now() / 1000) + 3600 })
    const signer = createSign('RSA-SHA256')
    signer.update(`${header}.${payload}`)
    const idToken = `${header}.${payload}.${signer.sign(privateKey).toString('base64url')}`
    const responses = [
      jsonResponse({
        issuer: `https://${domain}`,
        authorization_endpoint: `https://${domain}/authentication/oauth/authorize`,
        token_endpoint: `https://${domain}/authentication/oauth/token`,
        end_session_endpoint: `https://${domain}/authentication/logout`,
        jwks_uri: `https://${domain}/.well-known/jwks.json`,
        authorization_response_iss_parameter_supported: true,
      }),
      jsonResponse({ graphql_api: `https://${domain}/customer/api/${SHOPIFY_API_VERSION}/graphql` }),
      jsonResponse({ access_token: accessToken, expires_in: 3600, id_token: idToken, refresh_token: 'refresh-token-value' }),
      jsonResponse({ keys: [jwk] }),
      jsonResponse({ data: { customer: { id: 'gid://shopify/Customer/1', emailAddress: { emailAddress: email } } } }),
    ]
    const result = await completeCustomerLogin({
      env,
      siteUrl: 'https://ikonahair.com',
      query: { code: 'auth-code-value', state: transaction.state, analytics_trace_id: 'trace-value', iss: `https://${domain}` },
      stateCookie: transaction.state,
      pkceCookie: pkce,
      fetchImpl: async () => responses.shift() ?? jsonResponse({}),
    })
    const serialised = JSON.stringify(result)
    expect(result.status).toBe(302)
    expect(serialised).not.toContain(accessToken)
    expect(serialised).not.toContain(email)
    expect(serialised).not.toContain('auth-code-value')
    expect(serialised).not.toContain('trace-value')
    expect(serialised).not.toContain(`https://${domain}`)
    expect(result.body.status).toBe('signed-in')
    expect(result.redirect).toBe('https://ikonahair.com/')
    expect(result.cookies.some(cookie => cookie.name === 'ikona_oauth_state' && cookie.maxAge === 0)).toBe(true)
  })

  it('rejects a callback issuer that does not match discovery before exchanging the code', async () => {
    const transaction = { state: 'state-value', verifier: 'a'.repeat(43), nonce: 'nonce-value', returnPath: '/' }
    const pkce = loginCookies(transaction, sessionKey)[1]?.value ?? ''
    let calls = 0
    const result = await completeCustomerLogin({
      env,
      siteUrl: 'https://ikonahair.com',
      query: {
        code: 'auth-code-value',
        state: transaction.state,
        analytics_trace_id: 'trace-value',
        iss: 'https://evil.example/authentication/1',
      },
      stateCookie: transaction.state,
      pkceCookie: pkce,
      fetchImpl: async () => {
        calls += 1
        return jsonResponse({
          issuer: `https://${domain}`,
          authorization_endpoint: `https://${domain}/authentication/oauth/authorize`,
          token_endpoint: `https://${domain}/authentication/oauth/token`,
          end_session_endpoint: `https://${domain}/authentication/logout`,
          jwks_uri: `https://${domain}/.well-known/jwks.json`,
          authorization_response_iss_parameter_supported: true,
        })
      },
    })
    expect(result.status).toBe(400)
    expect(result.body).toEqual({ status: 'rejected', reason: 'issuer' })
    expect(calls).toBe(1)
    expect(JSON.stringify(result)).not.toContain('auth-code-value')
    expect(JSON.stringify(result)).not.toContain('evil.example')
    expect(JSON.stringify(result)).not.toContain('trace-value')
  })
})

describe('professional pricing isolation', () => {
  const retail = { amount: '200.00', currencyCode: 'GBP' }
  const contextual = {
    amount: { amount: '180.00', currencyCode: 'GBP' },
    locationId: 'gid://shopify/CompanyLocation/1',
    source: 'shopify' as const,
  }

  it('gives the retail price unless Shopify priced the approved location', () => {
    expect(priceForAudience({ audience: 'retail', approvedLocationId: contextual.locationId, retail, contextual }).amount).toEqual(retail)
    expect(priceForAudience({ audience: 'professional', approvedLocationId: null, retail, contextual })).toMatchObject({ reason: 'unauthorised', trade: false })
    expect(priceForAudience({
      audience: 'professional',
      approvedLocationId: 'gid://shopify/CompanyLocation/2',
      retail,
      contextual,
    }).reason).toBe('not-shopify-enforced')
    expect(priceForAudience({
      audience: 'professional',
      approvedLocationId: contextual.locationId,
      retail,
      contextual,
    })).toMatchObject({ amount: contextual.amount, trade: true, reason: 'shopify-professional' })
    expect(percentageDifference(retail, contextual.amount)).toBe(10)
  })

  it('keeps a trade price out of the public cache', () => {
    const decision = publicationForPrice('/products/fixture', true)
    expect(decision).toMatchObject({ scope: 'private', reason: 'trade-pricing' })
    expect(tradePriceIsIsolated(decision, true)).toBe(true)
    expect(tradePriceIsIsolated(classifyCache({ path: '/products/fixture' }), true)).toBe(false)
    const cookies = sessionCookies({
      accessToken: 'x'.repeat(9000),
      refreshToken: 'y'.repeat(9000),
      idToken: 'z'.repeat(9000),
      expiresAt: Date.now() + 60_000,
      customerId: 'gid://shopify/Customer/1',
      graphqlUrl: `https://${domain}/customer/api/${SHOPIFY_API_VERSION}/graphql`,
    }, sessionKey)
    expect(sessionFitsHeaderBudget(cookies).fits).toBe(false)
    expect(encryptPayload({ accessToken: 'secret-token' }, sessionKey)).not.toContain('secret-token')
  })
})
