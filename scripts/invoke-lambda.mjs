import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const originOnly = process.argv.includes('--origin')
const { handler } = await import('../.output/server/index.mjs')

function eventFor(path, { cookie, originSecret } = {}) {
  const headers = {}
  if (cookie) {
    headers.cookie = cookie
  }
  if (originSecret) {
    headers['x-ikona-origin-secret'] = originSecret
  }
  return {
    version: '2.0',
    routeKey: '$default',
    rawPath: path,
    rawQueryString: '',
    headers,
    cookies: cookie ? [cookie] : [],
    queryStringParameters: {},
    requestContext: {
      requestId: `local-${path}`,
      http: { method: 'GET', path },
    },
    isBase64Encoded: false,
  }
}

function header(response, name) {
  const headers = response.headers ?? {}
  const found = Object.entries(headers).find(([key]) => key.toLowerCase() === name)
  return found ? String(found[1]) : ''
}

async function invoke(path, options) {
  const response = await handler(eventFor(path, options))
  assert.equal(typeof response.statusCode, 'number', `${path} did not return a status code`)
  return response
}

function assertPrivate(response, path) {
  const cache = header(response, 'cache-control')
  assert.match(cache, /private/i, `${path} cache-control was ${cache}`)
  assert.match(cache, /no-store/i, `${path} cache-control was ${cache}`)
}

if (originOnly) {
  const secret = process.env.NUXT_ORIGIN_SECRET
  const denied = await invoke('/api/health')
  assert.equal(denied.statusCode, 403, 'Origin verification did not fail closed')
  assertPrivate(denied, 'denied health')
  assert.doesNotMatch(String(denied.body), new RegExp(secret))

  const allowed = await invoke('/api/health', { originSecret: secret })
  assert.equal(allowed.statusCode, 200)

  const rotated = await invoke('/api/health', { originSecret: process.env.NUXT_ORIGIN_SECRET_PREVIOUS })
  assert.equal(rotated.statusCode, 200, 'Previous origin secret was rejected during rotation')
  console.log('Origin secret rotation checks passed')
}
else {
  const health = await invoke('/api/health')
  assert.equal(health.statusCode, 200)
  assert.match(String(health.body), /"status":"ok"/)
  assert.doesNotMatch(String(health.body), /secret|token|password/i)
  assertPrivate(health, '/api/health')

  const account = await invoke('/account')
  assertPrivate(account, '/account')

  const accountChild = await invoke('/account/orders/1')
  assertPrivate(accountChild, '/account/orders/1')

  const home = await invoke('/')
  const homeCsp = header(home, 'content-security-policy')
  const homeCache = header(home, 'cache-control')
  if (homeCsp.includes('nonce-')) {
    assert.match(homeCache, /no-store/i, 'A nonce CSP response was publicly cacheable')
    assert.match(homeCsp, /'wasm-unsafe-eval'/)
    assert.doesNotMatch(homeCsp, /(?<!wasm-)'unsafe-eval'/)
  }
  else if (home.statusCode === 200) {
    assert.match(homeCache, /public/i)
  }

  const signedIn = await invoke('/', { cookie: 'ikona_session=example' })
  assertPrivate(signedIn, 'signed-in home')

  const child = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--origin'], {
    env: {
      ...process.env,
      NUXT_ORIGIN_VERIFY: 'true',
      NUXT_ORIGIN_SECRET: 'phase-1-origin-check',
      NUXT_ORIGIN_SECRET_PREVIOUS: 'previous-origin-check',
    },
    stdio: 'inherit',
  })
  if (child.status !== 0) {
    process.exit(child.status ?? 1)
  }
  console.log('Lambda payload 2.0 checks passed')
}
