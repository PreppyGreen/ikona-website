import { expect, test } from '@playwright/test'
import { developmentStoreConfigured } from './ci-env'

test('account pages stay private and send a guest to sign in', async ({ request }) => {
  const account = await request.get('/account', { maxRedirects: 0 })
  expect(account.status()).toBe(302)
  expect(account.headers().location).toContain('/account/login?return=%2Faccount')
  expect(account.headers()['cache-control']).toMatch(/private/)
  expect(account.headers()['cache-control']).toMatch(/no-store/)

  const order = await request.get('/account/orders/1001', { maxRedirects: 0 })
  expect(order.status()).toBe(302)
  expect(order.headers().location).toContain('return=%2Faccount%2Forders%2F1001')

  const rejected = await request.get('/account/orders/not-an-order', { maxRedirects: 0 })
  expect(rejected.headers().location).toContain('return=%2Faccount%2Forders')

  const api = await request.get('/api/account')
  expect(api.status()).toBe(developmentStoreConfigured() ? 401 : 503)
  expect(api.headers()['cache-control']).toMatch(/no-store/)
  expect(await api.text()).not.toContain('accessToken')
})
