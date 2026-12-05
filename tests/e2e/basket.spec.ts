import { expect, test } from '@playwright/test'
import { developmentStoreConfigured } from './ci-env'

const store = 'The development store is not available to this job.'

test('retail basket keeps Shopify lines, quantities, and checkout on the development store', async ({ page }) => {
  test.skip(!developmentStoreConfigured(), store)
  test.setTimeout(120_000)
  await page.goto('/products/genius-weft?shade=shade-001&length=20')
  await expect(page.locator('[data-product-ready="true"]')).toBeVisible()
  await page.getByRole('button', { name: 'Add to basket' }).first().click()
  const drawer = page.getByRole('dialog', { name: 'Your basket' })
  await expect(drawer).toBeVisible()
  await expect(drawer.getByText('£375.00').first()).toBeVisible()
  await expect(drawer.getByText('85 g per pack')).toBeVisible()
  await expect(drawer.getByText('Espresso')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Basket, 1 pack' }).first()).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await expect(page.locator('#main .ikona-product-buy').first()).toBeFocused()
  const basketButton = page.getByRole('button', { name: 'Basket, 1 pack' }).first()
  await basketButton.click()
  await expect(drawer).toBeVisible()
  await page.keyboard.press('Tab')
  expect(await page.evaluate(() => document.querySelector('dialog.ikona-basket-drawer')?.contains(document.activeElement))).toBe(true)
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await expect(basketButton).toBeFocused()
  await basketButton.click()
  await expect(drawer).toBeVisible()

  const increased = page.waitForResponse(response => response.url().includes('/api/basket') && response.request().method() === 'PATCH' && response.ok())
  await drawer.getByRole('button', { name: /Increase quantity of/ }).click()
  await increased
  await expect(drawer.getByText('£750.00').first()).toBeVisible()
  await expect(drawer.getByText('170 g total')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Basket, 2 packs' }).first()).toBeVisible()
  const decreased = page.waitForResponse(response => response.url().includes('/api/basket') && response.request().method() === 'PATCH' && response.ok())
  await drawer.getByRole('button', { name: /Decrease quantity of/ }).click()
  await decreased
  await expect(drawer.getByText('£375.00').first()).toBeVisible()

  await drawer.getByRole('link', { name: 'View basket' }).click()
  await expect(page).toHaveURL(/\/basket$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Your basket' })).toBeVisible()
  await expect(page.getByText('85 g per pack')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Checkout' })).toBeEnabled()

  await page.goto('/products/genius-weft?shade=shade-001&length=22')
  await expect(page.locator('[data-product-ready="true"]')).toBeVisible()
  await expect(page.getByRole('radio', { name: '22 inch' })).toBeChecked()
  await page.getByRole('button', { name: 'Add to basket' }).first().click()
  await expect(drawer).toBeVisible()
  await expect(drawer.getByText('£800.00').first()).toBeVisible()
  await expect(drawer.locator('.ikona-basket-line')).toHaveCount(2)
  await page.goto('/basket')
  await page.reload()
  await expect(page.locator('#main .ikona-basket-line')).toHaveCount(2)
  await expect(page.getByText('£800.00').first()).toBeVisible()
  await page.setViewportSize({ width: 320, height: 520 })
  await page.getByRole('button', { name: /Basket, 2 packs/ }).first().click()
  const removes = drawer.getByRole('button', { name: 'Remove' })
  await expect(removes).toHaveCount(2)
  for (let index = 0; index < 2; index += 1) {
    const remove = removes.nth(index)
    await remove.scrollIntoViewIfNeeded()
    await expect(remove).toBeVisible()
  }
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.getByRole('button', { name: 'Checkout' }).click()
  await page.waitForURL(/myshopify\.com|shopify\.com/)
  expect(page.url()).toMatch(/^https:\/\//)
  await page.goto('/basket')

  await page.goto('/products/genius-weft?shade=shade-002&length=20')
  await expect(page.getByRole('button', { name: 'Out of stock' }).first()).toBeDisabled()

  await page.goto('/basket')
  const lines = page.locator('#main .ikona-basket-line')
  await expect(lines).toHaveCount(2)
  await page.locator('#main').getByRole('button', { name: 'Remove' }).first().click()
  await expect(lines).toHaveCount(1)
  await page.locator('#main').getByRole('button', { name: 'Remove' }).click()
  await expect(page.getByRole('heading', { name: 'Your basket is empty' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Explore the collection' })).toHaveAttribute('href', '/shop')

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Your basket is empty' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Basket' }).first()).toBeVisible()

  await page.route('**/api/catalogue/products/genius-weft', async (route) => {
    if (route.request().method() !== 'POST') {
      await route.continue()
      return
    }
    const body = JSON.parse(route.request().postData() || '{}')
    body.quantity = 99
    await route.continue({ postData: JSON.stringify(body) })
  })
  await page.goto('/products/genius-weft?shade=shade-001&length=20')
  await expect(page.locator('[data-product-ready="true"]')).toBeVisible()
  await page.getByRole('button', { name: 'Add to basket' }).first().click()
  await expect(drawer.getByText(/Only \d+ packs/)).toBeVisible()
  await expect(drawer.getByRole('button', { name: /Increase quantity of/ })).toBeDisabled()
  await page.keyboard.press('Escape')
  await page.unroute('**/api/catalogue/products/genius-weft')

  await page.context().addCookies([{ name: 'ikona_basket', value: 'gid://shopify/Cart/expired-basket', url: 'http://127.0.0.1:3001/' }])
  await page.goto('/basket')
  await expect(page.locator('#main').getByRole('status')).toHaveText('Your basket has expired. Please add the items again.')
  await expect(page.getByRole('heading', { name: 'Your basket is empty' })).toBeVisible()
})

test('checkout stays closed while a quantity change is still being saved', async ({ page }) => {
  test.skip(!developmentStoreConfigured(), store)
  test.setTimeout(60_000)
  await page.goto('/products/genius-weft?shade=shade-001&length=20')
  await expect(page.locator('[data-product-ready="true"]')).toBeVisible()
  await page.getByRole('button', { name: 'Add to basket' }).first().click()
  const drawer = page.getByRole('dialog', { name: 'Your basket' })
  await expect(drawer.getByText('£375.00').first()).toBeVisible()
  let patches = 0
  let release = () => {}
  await page.route('**/api/basket', async (route) => {
    if (route.request().method() !== 'PATCH') {
      await route.continue()
      return
    }
    patches += 1
    await new Promise<void>((resolve) => {
      release = resolve
    })
    await route.continue()
  })
  const increase = drawer.getByRole('button', { name: /Increase quantity of/ })
  await increase.click()
  await expect.poll(() => patches).toBe(1)
  await expect(drawer.getByRole('button', { name: 'Checkout' })).toBeDisabled()
  await increase.click({ force: true })
  expect(patches).toBe(1)
  release()
  await expect(drawer.getByText('£750.00').first()).toBeVisible()
  await expect(drawer.getByRole('button', { name: 'Checkout' })).toBeEnabled()
})
