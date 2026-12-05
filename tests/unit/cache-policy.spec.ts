import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  API_METHODS,
  OAUTH_CALLBACK_METHODS,
  OAUTH_CALLBACK_PATH,
  OAUTH_CALLBACK_QUERY_KEYS,
  PRIVATE_CACHE_CONTROL,
  PUBLIC_CACHE_CONTROL,
  classifyCache,
} from '../../shared/cache/policy'

describe('cache isolation', () => {
  it('keeps the exact API path and its children private', () => {
    expect(classifyCache({ path: '/api' }).cacheControl).toBe(PRIVATE_CACHE_CONTROL)
    expect(classifyCache({ path: '/api/health' }).cacheControl).toBe(PRIVATE_CACHE_CONTROL)
  })

  it('keeps exact private routes and their wildcards private', () => {
    for (const path of ['/account', '/account/orders/1', '/basket', '/basket/saved', '/search', '/search/weft', '/preview', '/preview/journal']) {
      expect(classifyCache({ path }).scope).toBe('private')
    }
  })

  it('does not treat a consent cookie as a session', () => {
    const decision = classifyCache({ path: '/', cookieHeader: 'ikona_consent=granted' })
    expect(decision.scope).toBe('public')
    expect(decision.cacheControl).toBe(PUBLIC_CACHE_CONTROL)
  })

  it('keeps a public catalogue page cacheable and a professional response private', () => {
    expect(classifyCache({ path: '/products/genius-weft' })).toMatchObject({ scope: 'public', cacheControl: PUBLIC_CACHE_CONTROL })
    expect(classifyCache({ path: '/api/professional-prices' })).toMatchObject({ scope: 'private', cacheControl: PRIVATE_CACHE_CONTROL, reason: 'private-route' })
    expect(classifyCache({ path: '/account/professional-basket' })).toMatchObject({ scope: 'private', cacheControl: PRIVATE_CACHE_CONTROL, reason: 'private-route' })
    expect(classifyCache({ path: '/professionals' })).toMatchObject({ scope: 'public', cacheControl: PUBLIC_CACHE_CONTROL })
    expect(classifyCache({ path: '/professionals/apply' })).toMatchObject({ scope: 'private', cacheControl: PRIVATE_CACHE_CONTROL, reason: 'private-route' })
    expect(classifyCache({ path: '/admin/professionals' })).toMatchObject({ scope: 'private', cacheControl: PRIVATE_CACHE_CONTROL, reason: 'private-route' })
    expect(classifyCache({ path: '/api/admin/professionals' })).toMatchObject({ scope: 'private', cacheControl: PRIVATE_CACHE_CONTROL, reason: 'private-route' })
    expect(classifyCache({ path: '/__nuxt_content/editorial/sql_dump.txt' })).toMatchObject({ scope: 'private', cacheControl: PRIVATE_CACHE_CONTROL, reason: 'private-route' })
    expect(classifyCache({ path: '/products/genius-weft', tradePricing: true })).toMatchObject({ scope: 'private', cacheControl: PRIVATE_CACHE_CONTROL, reason: 'trade-pricing' })
  })

  it('keeps session, preview, trade prices and set-cookie responses out of the public cache', () => {
    expect(classifyCache({ path: '/products/genius-weft', cookieHeader: 'ikona_session=abc' }).reason).toBe('session-cookie')
    expect(classifyCache({ path: '/journal/care', preview: true }).reason).toBe('preview')
    expect(classifyCache({ path: '/products/genius-weft', tradePricing: true }).reason).toBe('trade-pricing')
    expect(classifyCache({ path: '/', setCookie: true }).reason).toBe('set-cookie')
  })

  it('refuses to cache a response whose CSP contains a nonce', () => {
    const decision = classifyCache({
      path: '/',
      contentSecurityPolicy: "script-src 'self' 'strict-dynamic' 'nonce-abc123'",
    })
    expect(decision.reason).toBe('csp-nonce')
    expect(decision.cacheControl).toBe(PRIVATE_CACHE_CONTROL)
  })

  it('allows a public cache when the CSP has no nonce', () => {
    const decision = classifyCache({
      path: '/products/genius-weft',
      contentSecurityPolicy: "script-src 'self'",
    })
    expect(decision.scope).toBe('public')
  })

  it('fails closed for unknown routes', () => {
    expect(classifyCache({ path: '/admin' }).reason).toBe('fail-closed')
    expect(classifyCache({ path: '/dev/design-system' }).reason).toBe('fail-closed')
  })

  it('documents OAuth callback forwarding and permitted methods', () => {
    expect(OAUTH_CALLBACK_PATH).toBe('/account/callback')
    expect(OAUTH_CALLBACK_QUERY_KEYS).toEqual(['code', 'state', 'error', 'iss'])
    expect(OAUTH_CALLBACK_METHODS).toEqual(['GET', 'HEAD'])
    expect(API_METHODS).toContain('POST')
    expect(classifyCache({ path: '/account/callback' }).scope).toBe('private')
  })
})

describe('CloudFront template', () => {
  const website = readFileSync('infrastructure/templates/website.yaml', 'utf8')
  const alarms = readFileSync('infrastructure/templates/cloudfront-alarms.yaml', 'utf8')

  it('declares the exact /api path and the /api/* wildcard', () => {
    expect(website).toContain('PathPattern: /api')
    expect(website).toContain('PathPattern: /api/*')
    expect(website).toContain('PathPattern: /account/callback')
  })

  it('posts add to basket on the private API behaviour', () => {
    const client = readFileSync('app/composables/useBasket.ts', 'utf8')
    expect(client).toContain('`/api/catalogue/products/${input.handle}`')
    expect(client).not.toContain('`/catalogue/products/${input.handle}`')
    const api = website.slice(website.indexOf('PathPattern: /api/*'), website.indexOf('PathPattern: /account/callback'))
    expect(api).toContain('POST')
    expect(api).toContain('CachePolicyId: 4135ea2d-6df8-44a3-9df3-4b5a84be39ad')
    const defaults = website.slice(website.indexOf('DefaultCacheBehavior:'), website.indexOf('CacheBehaviors:'))
    expect(defaults).toContain('AllowedMethods: [GET, HEAD, OPTIONS]')
    expect(defaults).not.toContain('POST')
  })

  it('keeps public HTML from forwarding cookies and disables caching on private paths', () => {
    expect(website).toContain('CookieBehavior: none')
    expect(website).toContain('CachePolicyId: 4135ea2d-6df8-44a3-9df3-4b5a84be39ad')
    expect(website).toContain('PathPattern: /account/*')
    expect(website).toContain('PathPattern: /basket/*')
  })

  it('keeps the CloudFront alarm in us-east-1 with the Global dimension', () => {
    expect(alarms).toContain('us-east-1')
    expect(alarms).toContain('Value: Global')
    expect(alarms).toContain('DistributionId')
    expect(website).not.toContain('AWS/CloudFront')
  })

  it('expires S3 access logs with a lifecycle policy and tags cost allocation', () => {
    expect(website).toContain('ExpirationInDays: !Ref LogRetentionDays')
    expect(website).toContain('CostCentre')
    expect(website).toContain('ikona-hair')
  })
})
