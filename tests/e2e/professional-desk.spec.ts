import { expect, test } from '@playwright/test'

test('the professional desk is private and does not use the storefront', async ({ page, request }) => {
  const home = await request.get('/')
  expect(home.headers()['x-frame-options']).toBe('DENY')

  const desk = await request.get('/admin/professionals?fixture=pending')
  expect(desk.status()).toBe(200)
  expect(desk.headers()['cache-control']).toMatch(/private, no-store/)
  expect(desk.headers()['x-frame-options']).toBeUndefined()

  const unauthenticated = await request.get('/api/admin/professionals', { headers: { cookie: 'ikona_session=customer-session' } })
  expect(unauthenticated.status()).toBe(401)
  expect(unauthenticated.headers()['x-shopify-retry-invalid-session-request']).toBe('1')
  expect(unauthenticated.headers()['cache-control']).toMatch(/no-store/)

  const malformed = await request.get('/api/admin/professionals', { headers: { authorization: 'Bearer not-a-token' } })
  expect(malformed.status()).toBe(401)

  await page.goto('/admin/professionals?fixture=pending')
  await expect(page.getByRole('heading', { name: 'Professional applications' })).toBeVisible()
  await expect(page.getByText('Fixture. These are not live Shopify applications.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Fixture Applicant 01' })).toBeVisible()
  await expect(page.getByRole('banner').getByText('IKONA Professionals')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Shop' })).toHaveCount(0)

  await page.goto('/admin/professionals?fixture=empty')
  await expect(page.getByText('No applications match this filter.')).toBeVisible()

  await page.goto('/admin/professionals?fixture=error')
  await expect(page.getByRole('alert')).toContainText('could not be read')

  await page.goto('/admin/professionals?fixture=loading')
  await expect(page.getByRole('status')).toContainText('Loading applications')

  await page.goto('/admin/professionals/90000001?fixture=missing-review')
  await expect(page.getByRole('heading', { name: 'Fixture Applicant' })).toBeVisible()
  await expect(page.getByText('No review record exists.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Approve application' })).toBeDisabled()
  await expect(page.getByText('Not recorded').first()).toBeVisible()

  await page.goto('/admin/professionals/90000001?fixture=disagreement')
  await expect(page.getByText('withholds professional pricing')).toBeVisible()

  await page.goto('/admin/professionals/block?fixture=eligible')
  await expect(page.getByText('Existing verified professional')).toBeVisible()
  await expect(page.getByText('not an unapproved applicant')).toBeVisible()
})
