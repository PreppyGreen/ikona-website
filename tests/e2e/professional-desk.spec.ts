import { expect, test } from '@playwright/test'
import { developmentStoreConfigured } from './ci-env'

test('the professional desk is private and does not use the storefront', async ({ page, request }) => {
  const home = await request.get('/')
  expect(home.headers()['x-frame-options']).toBe('DENY')

  const desk = await request.get('/admin/professionals?fixture=pending')
  expect(desk.status()).toBe(200)
  expect(desk.headers()['cache-control']).toMatch(/private, no-store/)
  expect(desk.headers()['x-frame-options']).toBeUndefined()

  const unauthenticated = await request.get('/api/admin/professionals', { headers: { cookie: 'ikona_session=customer-session' } })
  const denied = developmentStoreConfigured() ? 401 : 503
  expect(unauthenticated.status()).toBe(denied)
  if (denied === 401) {
    expect(unauthenticated.headers()['x-shopify-retry-invalid-session-request']).toBe('1')
  }
  expect(unauthenticated.headers()['cache-control']).toMatch(/no-store/)

  const malformed = await request.get('/api/admin/professionals', { headers: { authorization: 'Bearer not-a-token' } })
  expect(malformed.status()).toBe(denied)

  await page.goto('/admin/professionals?fixture=pending')
  await expect(page.getByRole('heading', { name: 'Professional applications' })).toBeVisible()
  await expect(page.getByText('Fixture. These are not live Shopify applications.')).toBeVisible()
  await expect(page.getByText('All applications')).toBeVisible()
  await expect(page.getByText('Pending review').first()).toBeVisible()
  await expect(page.getByText('Last updated')).toBeVisible()
  await expect(page.getByText('25 per page')).toBeVisible()
  const applicant = page.getByRole('link', { name: 'Fixture Applicant 01' })
  await expect(applicant).toBeVisible()
  await applicant.focus()
  await expect(applicant).toBeFocused()
  await expect(page.locator('header').getByText('IKONA Professionals')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Shop' })).toHaveCount(0)
  await expect(page.locator('s-badge')).toHaveText('Pending review')

  await page.goto('/admin/professionals?fixture=empty')
  await expect(page.getByText('No applications are pending review.')).toBeVisible()

  await page.goto('/admin/professionals?fixture=error')
  await expect(page.getByText('The application queue could not be read').first()).toBeVisible()
  await expect(page.getByText('Try again', { exact: true })).toBeVisible()

  await page.goto('/admin/professionals?fixture=loading')
  await expect(page.locator('p[role="status"]')).toContainText('Loading applications')

  await page.goto('/admin/professionals/90000001?fixture=missing-review')
  await expect(page.getByRole('heading', { name: 'Fixture Applicant' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Back to applications' })).toBeVisible()
  await expect(page.getByText('No review record exists.')).toBeVisible()
  await expect(page.locator('s-button', { hasText: 'Approve application' })).toHaveAttribute('disabled', 'true')
  await expect(page.getByText('Notes are read only in this version.')).toBeVisible()
  await expect(page.getByText('Technical Shopify details')).toBeVisible()
  await expect(page.getByText('Not supplied').first()).toBeVisible()

  await page.goto('/admin/professionals/90000001?fixture=disagreement')
  await expect(page.getByText('Professional access is not active.')).toBeVisible()
  await expect(page.getByText('does not read the application status')).toHaveCount(0)
  await expect(page.locator('s-button', { hasText: 'Approve application' })).toHaveAttribute('disabled', 'true')

  await page.goto('/admin/professionals/block?fixture=eligible')
  await expect(page.getByText('Professional access active')).toBeVisible()
  await expect(page.getByText('Application not required').or(page.getByText('Not required'))).toBeVisible()
  await expect(page.getByText('View professional account')).toBeVisible()
  await expect(page.getByText('unapproved')).toHaveCount(0)
})
