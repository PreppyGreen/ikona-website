#!/usr/bin/env node
/**
 * Check a deployed UAT origin for the customer routes and the search lock.
 * Refuses the production apex. Prints statuses only.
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
  '/shade-match',
  '/preview/editorial/held',
  '/_studio',
  '/dev/design-system',
  '/search',
  '/sitemap.xml',
  '/editorial/private',
]

function fail(message) {
  console.error(message)
  process.exitCode = 1
}

function allowedHost(hostname) {
  if (productionHosts.has(hostname)) {
    return false
  }
  if (hostname === 'uat.ikonahair.com') {
    return true
  }
  return hostname.endsWith('.cloudfront.net')
}

async function request(url, redirect) {
  const response = await fetch(url, { redirect, headers: { accept: 'text/html' } })
  const body = await response.text()
  return { response, body }
}

function header(response, name) {
  return response.headers.get(name) ?? ''
}

const base = process.argv[2]
if (!base) {
  fail('Usage: node scripts/verify-uat-release.mjs https://uat.ikonahair.com')
  process.exit(1)
}

let origin
try {
  origin = new URL(base)
} catch {
  fail('The UAT check URL is not valid.')
  process.exit(1)
}

if (origin.protocol !== 'https:' || !allowedHost(origin.hostname)) {
  fail(`Refusing to check ${origin.hostname}. The check allows uat.ikonahair.com and CloudFront hostnames.`)
  process.exit(1)
}

const root = origin.origin
let failed = false

function mark(message) {
  failed = true
  console.error(message)
}

try {
  const robots = await request(`${root}/robots.txt`, 'manual')
  console.log(`GET /robots.txt ${robots.response.status}`)
  if (robots.response.status !== 200) {
    mark('robots.txt did not return 200')
  }
  if (!robots.body.includes('User-agent: *') || !robots.body.includes('Disallow: /')) {
    mark('robots.txt does not disallow every crawler')
  }
  if (/sitemap/i.test(robots.body)) {
    mark('robots.txt references a sitemap')
  }

  for (const path of customerPaths) {
    const page = await request(`${root}${path}`, 'follow')
    console.log(`GET ${path} ${page.response.status}`)
    if (page.response.status !== 200) {
      mark(`${path} returned ${page.response.status}`)
      continue
    }
    const robotsHeader = header(page.response, 'x-robots-tag').toLowerCase()
    if (!robotsHeader.includes('noindex') || !robotsHeader.includes('nofollow') || !robotsHeader.includes('noarchive')) {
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

  const alias = await request(`${root}/stories/our-story`, 'manual')
  const location = header(alias.response, 'location')
  console.log(`GET /stories/our-story ${alias.response.status} ${location}`)
  if (alias.response.status !== 301 || !location.endsWith('/about')) {
    mark('/stories/our-story did not redirect to /about')
  }

  for (const path of privatePaths) {
    const page = await request(`${root}${path}`, 'manual')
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
