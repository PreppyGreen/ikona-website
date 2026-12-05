#!/usr/bin/env node
/**
 * Check a deployed UAT origin for the password gate and the search lock.
 * Refuses the production apex. Prints statuses only. Credentials stay in
 * the Authorization header and are not written to the log.
 *
 * IKONA_UAT_CHECK_ALLOW_LOCAL=1 allows http://127.0.0.1 for the unit test.
 * It does not allow ikonahair.com or www.ikonahair.com.
 */

const productionHosts = new Set(['ikonahair.com', 'www.ikonahair.com'])
const customerPaths = [
  '/',
  '/shop',
  '/collections/hair-extensions',
  '/products/genius-weft',
  '/about',
  '/hair-quality',
  '/colour-guide',
  '/shade-match',
  '/length-guide',
  '/guides/methods',
  '/haircare-guide',
  '/journal',
  '/journal/choosing-a-method',
  '/journal/finding-your-shade',
  '/professionals',
  '/contact',
  '/faq',
  '/delivery-returns',
  '/privacy-policy',
  '/terms',
  '/cookie-policy',
  '/basket',
  '/account',
]
const privatePaths = [
  '/preview/editorial/held',
  '/_studio',
  '/dev/design-system',
  '/search',
  '/sitemap.xml',
  '/editorial/private',
]
const challengePaths = ['/', '/favicon.svg', '/api/basket', '/account/callback', '/basket']

function fail(message) {
  console.error(message)
  process.exitCode = 1
}

function allowedHost(hostname, allowLocal) {
  if (productionHosts.has(hostname)) {
    return false
  }
  if (hostname === 'uat.ikonahair.com' || hostname.endsWith('.cloudfront.net')) {
    return true
  }
  return allowLocal && (hostname === '127.0.0.1' || hostname === 'localhost')
}

function basicHeader(username, password) {
  return `Basic ${Buffer.from(`${username}:${password}`, 'utf8').toString('base64')}`
}

async function request(url, redirect, authorization) {
  const headers = { accept: 'text/html' }
  if (authorization) {
    headers.authorization = authorization
  }
  const response = await fetch(url, { redirect, headers })
  const body = await response.text()
  return { response, body }
}

function header(response, name) {
  return response.headers.get(name) ?? ''
}

function isGateChallenge(response) {
  const challenge = header(response, 'www-authenticate').toLowerCase()
  return response.status === 401
    && challenge.includes('basic')
    && challenge.includes('realm="ikona uat"')
}

function robotsDenied(response) {
  const value = header(response, 'x-robots-tag').toLowerCase()
  return value.includes('noindex') && value.includes('nofollow') && value.includes('noarchive')
}

function shopifySignIn(location, base) {
  let url
  try {
    url = new URL(location, base)
  }
  catch {
    return false
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) {
    return false
  }
  const host = url.hostname.toLowerCase()
  return host === 'shopify.com' || host.endsWith('.shopify.com') || host.endsWith('.myshopify.com')
}

async function requestStayingOnOrigin(url, authorization) {
  const origin = new URL(url).origin
  let current = url
  for (let hop = 0; hop < 4; hop += 1) {
    const result = await request(current, 'manual', authorization)
    if (result.response.status < 300 || result.response.status >= 400) {
      return result
    }
    const location = header(result.response, 'location')
    if (!location) {
      return result
    }
    const next = new URL(location, current)
    if (next.origin !== origin) {
      return result
    }
    current = next.href
  }
  return request(current, 'manual', authorization)
}

const base = process.argv[2]
if (!base) {
  fail('Usage: node scripts/verify-uat-release.mjs https://uat.ikonahair.com')
  process.exit(1)
}

const username = process.env.IKONA_BASIC_AUTH_USERNAME ?? ''
const password = process.env.IKONA_BASIC_AUTH_PASSWORD ?? ''
if (username.length === 0 || password.length === 0) {
  fail('IKONA_BASIC_AUTH_USERNAME and IKONA_BASIC_AUTH_PASSWORD are required. Refusing to check UAT.')
  process.exit(1)
}

let origin
try {
  origin = new URL(base)
} catch {
  fail('The UAT check URL is not valid.')
  process.exit(1)
}

const allowLocal = process.env.IKONA_UAT_CHECK_ALLOW_LOCAL === '1'
const secure = origin.protocol === 'https:' || (allowLocal && origin.protocol === 'http:')
if (!secure || !allowedHost(origin.hostname, allowLocal)) {
  fail(`Refusing to check ${origin.hostname}. The check allows uat.ikonahair.com and CloudFront hostnames.`)
  process.exit(1)
}

const root = origin.origin
const authorized = basicHeader(username, password)
const rejected = basicHeader(username, `invalid-${password}`)
let failed = false

function mark(message) {
  failed = true
  console.error(message)
}

function assertChallenge(label, result) {
  console.log(`${label} ${result.response.status}`)
  if (!isGateChallenge(result.response)) {
    mark(`${label} did not return the UAT basic authentication challenge`)
  }
  if (!robotsDenied(result.response)) {
    mark(`${label} is missing X-Robots-Tag noindex, nofollow, noarchive`)
  }
  if (!header(result.response, 'cache-control').toLowerCase().includes('no-store')) {
    mark(`${label} is missing Cache-Control no-store`)
  }
}

try {
  const robots = await request(`${root}/robots.txt`, 'manual')
  console.log(`GET /robots.txt ${robots.response.status}`)
  if (robots.response.status !== 200) {
    mark('robots.txt did not return 200')
  }
  if (isGateChallenge(robots.response)) {
    mark('robots.txt requested basic authentication')
  }
  if (!robots.body.includes('User-agent: *') || !robots.body.includes('Disallow: /')) {
    mark('robots.txt does not disallow every crawler')
  }
  if (/sitemap/i.test(robots.body)) {
    mark('robots.txt references a sitemap')
  }

  for (const path of challengePaths) {
    const open = await request(`${root}${path}`, 'manual')
    assertChallenge(`GET ${path} unauthenticated`, open)
    const wrong = await request(`${root}${path}`, 'manual', rejected)
    assertChallenge(`GET ${path} incorrect credentials`, wrong)
  }

  for (const path of customerPaths) {
    const page = await requestStayingOnOrigin(`${root}${path}`, authorized)
    console.log(`GET ${path} ${page.response.status}`)
    if (isGateChallenge(page.response)) {
      mark(`${path} rejected the configured basic authentication credentials`)
      continue
    }
    if (path === '/account' && (page.response.status === 302 || page.response.status === 303) && shopifySignIn(header(page.response, 'location'), root)) {
      if (!robotsDenied(page.response)) {
        mark(`${path} is missing X-Robots-Tag noindex, nofollow, noarchive`)
      }
      continue
    }
    if (page.response.status !== 200) {
      mark(`${path} returned ${page.response.status}`)
      continue
    }
    if (!robotsDenied(page.response)) {
      mark(`${path} is missing X-Robots-Tag noindex, nofollow, noarchive`)
    }
    if (!page.body.includes('noindex, nofollow, noarchive')) {
      mark(`${path} is missing the robots meta tag`)
    }
    const canonical = page.body.match(/rel="canonical"[^>]*href="([^"]+)"|property="og:url"[^>]*content="([^"]+)"/g) ?? []
    for (const tag of canonical) {
      if (tag.includes('uat.ikonahair.com') || tag.includes('cloudfront.net') || tag.includes('ikonahair.com')) {
        mark(`${path} publishes a UAT or CloudFront canonical or Open Graph URL`)
      }
    }
  }

  const favicon = await request(`${root}/favicon.svg`, 'manual', authorized)
  console.log(`GET /favicon.svg ${favicon.response.status}`)
  if (isGateChallenge(favicon.response) || favicon.response.status !== 200) {
    mark(`/favicon.svg returned ${favicon.response.status}`)
  }

  for (const path of ['/api/basket', '/account/callback']) {
    const page = await request(`${root}${path}`, 'manual', authorized)
    console.log(`GET ${path} ${page.response.status}`)
    if (isGateChallenge(page.response)) {
      mark(`${path} rejected the configured basic authentication credentials`)
    }
  }

  const alias = await request(`${root}/stories/our-story`, 'manual', authorized)
  const location = header(alias.response, 'location')
  console.log(`GET /stories/our-story ${alias.response.status} ${location}`)
  if (alias.response.status !== 301 || !location.endsWith('/about')) {
    mark('/stories/our-story did not redirect to /about')
  }

  for (const path of privatePaths) {
    const page = await request(`${root}${path}`, 'manual', authorized)
    console.log(`GET ${path} ${page.response.status}`)
    if (page.response.status !== 404) {
      mark(`${path} returned ${page.response.status}`)
    }
  }
} catch (error) {
  mark(error instanceof Error ? error.message : 'UAT check failed')
}

if (failed) {
  process.exit(1)
}
console.log('uat-check: passed')
