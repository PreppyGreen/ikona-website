import { expect, test, type Page } from '@playwright/test'
import { developmentStoreConfigured } from './ci-env'

const store = 'The development store is not available to this job.'

async function addEspresso(page: Page) {
  await page.goto('/products/genius-weft?shade=shade-001&length=20')
  await expect(page.locator('[data-product-ready="true"]')).toBeVisible()
  await page.getByRole('button', { name: 'Add to basket' }).first().click()
  const drawer = page.getByRole('dialog', { name: 'Your basket' })
  await expect(drawer.getByText('£375.00').first()).toBeVisible()
  return drawer
}

test('retail journey keeps history, basket state, and private commerce data', async ({ page }) => {
  test.skip(!developmentStoreConfigured(), store)
  test.setTimeout(180_000)
  const logs: string[] = []
  page.on('console', (message) => logs.push(message.text()))

  const timings: { page: string, dom: number, load: number }[] = []
  for (const path of ['/', '/collections/hair-extensions', '/products/genius-weft']) {
    await page.goto(path, { waitUntil: 'load' })
    timings.push(await page.evaluate(() => {
      const entry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
      return { page: location.pathname, dom: Math.round(entry.domContentLoadedEventEnd), load: Math.round(entry.loadEventEnd) }
    }))
  }
  test.info().annotations.push({ type: 'performance', description: JSON.stringify(timings) })
  console.log(`phase-3d-performance ${JSON.stringify(timings)}`)

  const home = await page.goto('/')
  expect(home?.headers()['x-robots-tag'] ?? '').not.toMatch(/index, ?follow/)
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)

  await page.goto('/shop')
  await page.locator('#main').getByRole('link', { name: 'Shop all extensions' }).click()
  await expect(page).toHaveURL(/\/collections\/hair-extensions$/)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/collections\/hair-extensions$/)
  await page.getByRole('link', { name: 'View product' }).first().click()
  await expect(page).toHaveURL(/\/products\/genius-weft$/)
  await expect(page.locator('[data-product-ready="true"]')).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(/\/collections\/hair-extensions$/)
  await page.goForward()
  await expect(page).toHaveURL(/\/products\/genius-weft$/)
  await expect(page.locator('[data-product-ready="true"]')).toBeVisible()

  const productHtml = await (await page.request.get('/products/genius-weft')).text()
  expect(productHtml).not.toContain('gid://shopify/Cart')
  expect(productHtml).not.toContain('/cart/c/')
  expect(productHtml).not.toContain('shpat_')

  await page.getByRole('button', { name: 'Add to basket' }).first().click()
  const drawer = page.getByRole('dialog', { name: 'Your basket' })
  await expect(drawer.getByText('£375.00').first()).toBeVisible()
  await expect(page.locator('p.sr-only[aria-live="polite"]')).toContainText('Added IKONA Genius Weft')
  await expect(page.getByRole('button', { name: 'Basket, 1 pack' }).first()).toBeVisible()
  const basketApi = await (await page.request.get('/api/basket')).text()
  expect(basketApi).not.toContain('gid://shopify')
  expect(basketApi).not.toContain('/cart/c/')
  expect(basketApi).not.toContain('shpat_')

  await drawer.getByRole('link', { name: 'View basket' }).click()
  await expect(page).toHaveURL(/\/basket$/)
  await expect(page.locator('#main .ikona-basket-line')).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Basket, 1 pack' }).first()).toBeVisible()
  const basketPage = await page.request.get('/basket')
  expect(basketPage.headers()['cache-control']).toMatch(/private/)
  expect(basketPage.headers()['cache-control']).toMatch(/no-store/)

  await page.locator('#main').getByRole('button', { name: /Increase quantity of/ }).click()
  await expect(page.locator('p.sr-only[aria-live="polite"]')).toContainText('Quantity updated to 2 packs.')
  await expect(page.getByText('£750.00').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Basket, 2 packs' }).first()).toBeVisible()
  await page.getByRole('button', { name: 'Basket, 2 packs' }).first().click()
  await expect(drawer.locator('input')).toHaveValue('2')

  await page.goBack()
  await expect(page).toHaveURL(/\/products\/genius-weft/)
  await expect(page.getByRole('button', { name: 'Basket, 2 packs' }).first()).toBeVisible()
  await page.goForward()
  await expect(page).toHaveURL(/\/basket$/)
  await expect(page.locator('#main .ikona-basket-line input')).toHaveValue('2')

  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
  }

  const joined = logs.join('\n')
  expect(joined).not.toContain('gid://shopify/Cart')
  expect(joined).not.toContain('/cart/c/')
  expect(joined).not.toContain('shpat_')
})

test('a temporary basket failure keeps the saved lines', async ({ page }) => {
  test.skip(!developmentStoreConfigured(), store)
  test.setTimeout(90_000)
  const drawer = await addEspresso(page)
  await page.route('**/api/basket', async (route) => {
    if (route.request().method() !== 'PATCH') {
      await route.continue()
      return
    }
    await route.fulfill({
      status: 503,
      contentType: 'application/json',
      body: JSON.stringify({ statusMessage: 'The basket could not be updated. Your items are still saved.' }),
    })
  })
  await drawer.getByRole('button', { name: /Increase quantity of/ }).click()
  await expect(drawer.getByText('The basket could not be updated. Your items are still saved.')).toBeVisible()
  await expect(drawer.getByText('£375.00').first()).toBeVisible()
  await expect(page.locator('p.sr-only[aria-live="polite"]')).toContainText('still saved')
  await page.unroute('**/api/basket')

  await page.route('**/api/basket', async (route) => {
    if (route.request().method() !== 'GET') {
      await route.continue()
      return
    }
    await route.fulfill({
      status: 503,
      contentType: 'application/json',
      body: JSON.stringify({ statusMessage: 'The basket could not be updated. Your items are still saved.' }),
    })
  })
  await page.goto('/basket')
  await expect(page.locator('#main').getByText('The basket could not be updated. Your items are still saved.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Your basket is empty' })).toHaveCount(0)
  await page.unroute('**/api/basket')
  await page.reload()
  await expect(page.locator('#main .ikona-basket-line')).toHaveCount(1)
  await expect(page.getByText('£375.00').first()).toBeVisible()
})

test('checkout sends one navigation for the latest basket', async ({ page }) => {
  test.skip(!developmentStoreConfigured(), store)
  test.setTimeout(90_000)
  await addEspresso(page)
  await page.goto('/basket')
  let calls = 0
  let release = () => {}
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/api/basket/checkout', async (route) => {
    calls += 1
    await gate
    await route.continue()
  })
  const checkout = page.getByRole('button', { name: 'Checkout' })
  const pending = checkout.click()
  try {
    await expect.poll(() => calls).toBe(1)
    await expect(page.locator('p.sr-only[aria-live="polite"]')).toContainText('Opening checkout.')
    await checkout.click({ force: true })
    expect(calls).toBe(1)
  }
  finally {
    release()
  }
  await pending
  await expect(page).toHaveURL(/myshopify\.com|shopify\.com/)
  expect(page.url()).toMatch(/^https:\/\//)
})

test('a missing catalogue record is not an empty catalogue', async ({ page }) => {
  const missingProduct = await page.goto('/products/not-a-real-product')
  expect(missingProduct?.status()).toBe(404)
  await expect(page.getByRole('heading', { name: 'This page is not available.' })).toBeVisible()

  const missingCollection = await page.request.get('/catalogue/collections/not-a-collection')
  expect(missingCollection.status()).toBe(404)
  await page.goto('/collections/not-a-collection')
  await expect(page.getByRole('heading', { name: 'This page is not available.' })).toBeVisible()
  await expect(page.getByText('This collection has no products yet.')).toHaveCount(0)
})
