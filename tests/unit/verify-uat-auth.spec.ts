import { spawn } from 'node:child_process'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { describe, expect, it } from 'vitest'

const username = 'uat-reviewer'
const password = 'uat-review-secret'
const token = Buffer.from(`${username}:${password}`, 'utf8').toString('base64')
const customer = new Set([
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
])
const closed = new Set([
  '/preview/editorial/held',
  '/_studio',
  '/dev/design-system',
  '/search',
  '/sitemap.xml',
  '/editorial/private',
])

function listen(): Promise<{ server: Server, url: string }> {
  const server = createServer((req, response) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1')
    if (url.pathname === '/robots.txt') {
      response.writeHead(200, { 'content-type': 'text/plain' })
      response.end('User-agent: *\nDisallow: /\n')
      return
    }
    if (req.headers.authorization !== `Basic ${token}`) {
      response.writeHead(401, {
        'www-authenticate': 'Basic realm="IKONA UAT", charset="UTF-8"',
        'cache-control': 'private, no-store',
        'x-robots-tag': 'noindex, nofollow, noarchive',
      })
      response.end('Authentication required.\n')
      return
    }
    if (url.pathname === '/stories/our-story') {
      response.writeHead(301, { location: '/about' })
      response.end()
      return
    }
    if (closed.has(url.pathname)) {
      response.writeHead(404)
      response.end('missing')
      return
    }
    if (url.pathname === '/favicon.svg') {
      response.writeHead(200, { 'content-type': 'image/svg+xml' })
      response.end('<svg></svg>')
      return
    }
    if (url.pathname === '/api/basket') {
      response.writeHead(200, { 'content-type': 'application/json' })
      response.end('{"lines":[]}')
      return
    }
    if (url.pathname === '/account/callback') {
      response.writeHead(400, { 'content-type': 'text/plain' })
      response.end('missing code')
      return
    }
    if (url.pathname === '/account') {
      response.writeHead(302, {
        location: '/account/login?return=%2Faccount',
        'x-robots-tag': 'noindex, nofollow, noarchive',
      })
      response.end()
      return
    }
    if (url.pathname === '/account/login') {
      response.writeHead(302, {
        location: 'https://shopify.com/authentication/oauth/authorize',
        'x-robots-tag': 'noindex, nofollow, noarchive',
      })
      response.end('Sign in')
      return
    }
    if (customer.has(url.pathname)) {
      response.writeHead(200, {
        'content-type': 'text/html',
        'x-robots-tag': 'noindex, nofollow, noarchive',
      })
      response.end('<meta name="robots" content="noindex, nofollow, noarchive">')
      return
    }
    response.writeHead(404)
    response.end('missing')
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address() as AddressInfo
      resolve({ server, url: `http://127.0.0.1:${address.port}` })
    })
  })
}

function run(url: string, env: NodeJS.ProcessEnv) {
  return new Promise<{ status: number | null, stdout: string, stderr: string }>((resolve, reject) => {
    const child = spawn(process.execPath, ['scripts/verify-uat-release.mjs', url], {
      env: { ...process.env, ...env },
    })
    let stdout = ''
    let stderr = ''
    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    child.stdout.on('data', (chunk: string) => {
      stdout += chunk
    })
    child.stderr.on('data', (chunk: string) => {
      stderr += chunk
    })
    child.on('error', reject)
    child.on('close', status => resolve({ status, stdout, stderr }))
  })
}

describe('UAT release check', () => {
  it('accepts a public robots file, rejects bad credentials, and passes valid credentials', async () => {
    const { server, url } = await listen()
    try {
      const result = await run(url, {
        IKONA_UAT_CHECK_ALLOW_LOCAL: '1',
        IKONA_BASIC_AUTH_USERNAME: username,
        IKONA_BASIC_AUTH_PASSWORD: password,
      })
      const output = `${result.stdout}${result.stderr}`
      expect(output).not.toContain(password)
      expect(output).not.toContain(token)
      expect(result.status, output).toBe(0)
      expect(output).toContain('GET /robots.txt 200')
      expect(output).toContain('GET / unauthenticated 401')
      expect(output).toContain('GET /api/basket incorrect credentials 401')
      expect(output).toContain('GET /account/callback 400')
      expect(output).toContain('GET /account 302')
      expect(output).not.toContain('/account is missing the robots meta tag')
      expect(output).toContain('uat-check: passed')
    } finally {
      await new Promise((resolve) => server.close(resolve))
    }
  })

  it('fails when a protected page is public', async () => {
    const server = createServer((req, response) => {
      response.writeHead(req.url === '/robots.txt' ? 200 : 200, { 'content-type': 'text/plain' })
      response.end(req.url === '/robots.txt' ? 'User-agent: *\nDisallow: /\n' : 'open')
    })
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', () => resolve()))
    const address = server.address() as AddressInfo
    try {
      const result = await run(`http://127.0.0.1:${address.port}`, {
        IKONA_UAT_CHECK_ALLOW_LOCAL: '1',
        IKONA_BASIC_AUTH_USERNAME: username,
        IKONA_BASIC_AUTH_PASSWORD: password,
      })
      expect(result.status).toBe(1)
      expect(`${result.stdout}${result.stderr}`).not.toContain(password)
    } finally {
      await new Promise(resolve => server.close(resolve))
    }
  })

  it('refuses the production apex even when the local test switch is set', async () => {
    const result = await run('https://ikonahair.com', {
      IKONA_UAT_CHECK_ALLOW_LOCAL: '1',
      IKONA_BASIC_AUTH_USERNAME: username,
      IKONA_BASIC_AUTH_PASSWORD: password,
    })
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('Refusing to check ikonahair.com')
    expect(`${result.stdout}${result.stderr}`).not.toContain(password)
  })
})
