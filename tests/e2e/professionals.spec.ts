import { expect, test } from '@playwright/test'
import { developmentStoreConfigured } from './ci-env'

test('the professionals page explains the application and does not show a price', async ({ page }) => {
  test.setTimeout(90_000)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const headerAccess = page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Professional access' })
  await expect(headerAccess).toHaveAttribute('href', '/professionals')
  await headerAccess.click()
  await expect(page).toHaveURL(/\/professionals$/)
  await expect(headerAccess).toHaveAttribute('aria-current', 'page')

  await expect(page.getByRole('heading', { level: 1, name: 'For professionals who expect more.' })).toBeVisible()
  await expect(page.getByText('Enjoy 10% off the collection as an approved professional.')).toHaveCount(1)
  await expect(page.getByRole('heading', { name: 'The professional advantage.' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Exclusive pricing' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Three signature methods' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Creative freedom' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Your creativity. Your signature.' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Explore the collection' })).toHaveAttribute('href', '/collections/hair-extensions')
  await expect(page.getByRole('heading', { name: 'Become an IKONA professional' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Professional questions' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Let\'s create something iconic.' })).toBeVisible()
  await expect(page.getByText('Become part of the IKONA professional community.')).toBeVisible()
  const apply = page.getByRole('main').getByRole('link', { name: 'Apply for professional access' })
  await expect(apply).toHaveCount(2)
  await expect(apply.first()).toHaveAttribute('href', '/professionals/apply')
  await expect(apply.last()).toHaveAttribute('href', '/professionals/apply')
  const signIn = page.getByRole('main').getByRole('link', { name: 'Already registered? Sign in' })
  await expect(signIn).toHaveCount(2)
  await expect(signIn.nth(0)).toHaveAttribute('href', '/account/login')
  await expect(signIn.nth(1)).toHaveAttribute('href', '/account/login')
  await signIn.first().focus()
  await expect(signIn.first()).toBeFocused()
  await expect(page.getByRole('main').getByText(/basket/i)).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Continue shopping' })).toHaveCount(0)
  await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Apply for professional access' })).toHaveAttribute('href', '/professionals/apply')
  await expect(page.locator('main img[alt="A stylist fitting hair extensions at the crown."]')).toHaveCount(1)
  await expect(page.getByText('£')).toHaveCount(0)
  await expect(page.getByText('Shopify')).toHaveCount(0)

  const eligibility = page.locator('summary', { hasText: 'Who can apply?' })
  await eligibility.focus()
  await page.keyboard.press('Enter')
  await expect(eligibility).toBeFocused()
  await expect(page.getByText('Submitting the form does not approve the application.')).toBeVisible()
  await page.locator('summary', { hasText: 'How does professional pricing work?' }).click()
  await expect(page.getByText('The shop calculates that price.')).toBeVisible()
  await page.locator('summary', { hasText: 'How is an application reviewed?' }).click()
  await expect(page.getByText('A review time has not been set.')).toBeVisible()
  await page.locator('summary', { hasText: 'Does it cost anything to apply?' }).click()
  await expect(page.getByText('The application form does not take a payment.')).toBeVisible()
  await expect(page.getByText('A fee for applying has not been set, so this page does not state one.')).toBeVisible()

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/professionals')
  await page.waitForFunction(() => {
    const runtime = window as Window & { useNuxtApp?: () => { isHydrating?: boolean } }
    const nuxt = runtime.useNuxtApp?.()
    return Boolean(nuxt) && nuxt?.isHydrating === false
  })
  await page.getByRole('button', { name: 'Open menu' }).click()
  const mobileAccess = page.getByRole('navigation', { name: 'Mobile' }).getByRole('link', { name: 'Professional access' })
  await expect(mobileAccess).toHaveAttribute('href', '/professionals')
  await expect(mobileAccess).toHaveAttribute('aria-current', 'page')
  await page.getByRole('button', { name: 'Close menu' }).click()
  await expect(page.getByRole('navigation', { name: 'Mobile' })).toBeHidden()

  await page.getByRole('link', { name: 'Explore the collection' }).click()
  await expect(page).toHaveURL(/\/collections\/hair-extensions$/)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/professionals')
    await expect(page.getByRole('heading', { level: 1, name: 'For professionals who expect more.' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
    await page.screenshot({ path: `docs/design/review/professionals-engagement/professionals-${width}.png`, fullPage: true })
  }
})

test('a guest is returned to the application after sign-in', async ({ request }) => {
  const response = await request.get('/professionals/apply', { maxRedirects: 0 })
  expect(response.status()).toBe(302)
  expect(response.headers().location).toContain('/account/login?return=%2Fprofessionals%2Fapply')
  expect(response.headers()['cache-control']).toMatch(/private/)
  expect(response.headers()['cache-control']).toMatch(/no-store/)

  const forged = await request.post('/api/account/professional-application', {
    headers: { origin: 'https://evil.example' },
    data: { status: 'approved', customerId: 'gid://shopify/Customer/1' },
  })
  expect(forged.status()).toBe(403)
  expect(forged.headers()['cache-control']).toMatch(/no-store/)
  expect(await forged.text()).not.toContain('approved')

  const guest = await request.post('/api/account/professional-application', {
    headers: { origin: 'http://127.0.0.1:3001' },
    data: { status: 'approved', customerId: 'gid://shopify/Customer/1', email: 'intruder@example.com' },
  })
  expect(guest.status()).toBe(developmentStoreConfigured() ? 401 : 503)
  const guestBody = await guest.text()
  expect(guestBody).not.toContain('approved')
  expect(guestBody).not.toContain('intruder@example.com')
})

test('the fixture screens show the form, the validation, the confirmation, and a pending account', async ({ page }) => {
  const views = [
    ['/professionals/review?view=form', 'application-form'],
    ['/professionals/review?view=invalid', 'application-validation'],
    ['/professionals/review?view=received', 'application-received'],
    ['/professionals/review?view=account', 'account-pending'],
  ] as const
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    for (const [path, name] of views) {
      await page.goto(path)
      await expect(page.locator('body')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
      await page.screenshot({ path: `docs/design/review/phase-4d/${name}-${width}.png`, fullPage: true })
    }
  }
})

test('the application form validates with the keyboard and does not submit a fixture', async ({ page }) => {
  await page.goto('/professionals/review?view=form')
  await page.waitForFunction(() => {
    const form = document.querySelector('form')
    return Boolean(document.querySelector('#__nuxt')?.__vue_app__ && form && '__vueParentComponent' in form)
  })
  await expect(page.getByText('Test fixture. This is not a live application.')).toBeVisible()
  await page.getByRole('textbox', { name: 'First name' }).fill('')
  await page.getByRole('textbox', { name: 'Last name' }).fill('')
  await page.getByRole('button', { name: 'Submit application' }).focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/professionals\/review\?view=form$/)
  await expect(page.getByText('Enter your first name.')).toBeVisible()
  await expect(page.getByText('Confirm that you are a hair extension professional and that these details are accurate.')).toBeVisible()
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.method() === 'POST') {
      requests.push(request.url())
    }
  })
  await page.getByRole('button', { name: 'Submit application' }).click()
  expect(requests).toEqual([])
})
