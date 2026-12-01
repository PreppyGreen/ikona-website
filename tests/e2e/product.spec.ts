import { expect, test } from '@playwright/test'

test('product page keeps the lifestyle photograph until the shade frame is chosen', async ({ page }) => {
  test.setTimeout(60_000)
  const choose = (name: string) => page.locator('label').filter({ has: page.getByRole('radio', { name }) }).click()

  await page.goto('/products/genius-weft?shade=shade-006&length=22')
  await expect(page.locator('[data-product-ready="true"]')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: 'IKONA Genius Weft' })).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Champagne Blonde' })).toBeChecked()
  await expect(page.getByRole('radio', { name: '22 inch' })).toBeChecked()
  await expect(page.getByText('Length: 22″')).toBeVisible()
  await expect(page.locator('.ikona-product-price').first()).toHaveText(/£\d/)
  await expect(page.locator('a[href*="checkout"]')).toHaveCount(0)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/products\/genius-weft$/)

  const hero = page.locator('.ikona-product-photo')
  await expect(hero).toHaveAttribute('alt', /Development photograph/)
  await expect(page.locator('.ikona-product-caption')).toHaveText('Style inspiration')
  await choose('Espresso')
  await expect(hero).toHaveAttribute('alt', /Development photograph/)
  await choose('Champagne Blonde')
  await expect(hero).toHaveAttribute('alt', /Development photograph/)

  await page.getByRole('button', { name: 'Show the shade photograph' }).click()
  await expect(hero).toHaveAttribute('alt', /Provisional shade photograph of Champagne Blonde/)
  await expect(page.locator('.ikona-product-caption')).toHaveText('Champagne Blonde · Shade detail')
  await page.getByRole('button', { name: 'Show the product photograph' }).click()
  await expect(hero).toHaveAttribute('alt', /Development photograph/)

  await choose('24 inch')
  await expect(page).toHaveURL(/shade=shade-006/)
  await expect(page).toHaveURL(/length=24/)
  await page.getByRole('button', { name: 'Enlarge photograph' }).click()
  const lightbox = page.getByRole('dialog', { name: 'Photograph' })
  await expect(lightbox).toBeVisible()
  await expect(lightbox).toContainText('1 of 2')
  await lightbox.getByRole('button', { name: 'Next photograph' }).click()
  await expect(lightbox).toContainText('2 of 2')
  await lightbox.getByRole('button', { name: 'Close' }).click()
  await expect(lightbox).toBeHidden()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)

  await page.goto('/products/genius-weft?shade=shade-001&length=20')
  await expect(page.locator('[data-product-ready="true"]')).toBeVisible()
  await expect(page.locator('.ikona-product-price').first()).toHaveText('£375.00')
  await expect(page.getByText('Including VAT')).toBeVisible()
  await expect(page.getByText(/per pack/)).toHaveCount(0)
  await expect(page.getByText('1 pack · 85 g')).toBeVisible()
  await page.getByRole('button', { name: 'Increase quantity' }).click()
  await expect(page.locator('.ikona-product-price').first()).toHaveText('£750.00')
  await expect(page.getByText('£375.00 per pack')).toBeVisible()
  await expect(page.getByText('2 packs · 170 g')).toBeVisible()
  await page.getByRole('button', { name: 'Increase quantity' }).click()
  await expect(page.locator('.ikona-product-price').first()).toHaveText('£1,125.00')
  await expect(page.getByText('3 packs · 255 g')).toBeVisible()

  await page.getByRole('button', { name: 'Shade matching' }).click()
  const shadeGuide = page.getByRole('dialog', { name: 'Shade matching is not published yet' })
  await expect(shadeGuide).toBeVisible()
  await shadeGuide.getByRole('button', { name: 'Close' }).click()
  await page.locator('#main').getByRole('button', { name: 'Length guide' }).click()
  const lengthGuide = page.getByRole('dialog', { name: 'Length guide is not published yet' })
  await expect(lengthGuide).toBeVisible()
  await lengthGuide.getByRole('button', { name: 'Close' }).click()

  await page.goto('/products/genius-weft?shade=shade-002&length=20')
  await expect(page.locator('[data-product-ready="true"]')).toBeVisible()
  await expect(page.getByRole('radio', { name: /Dark Chocolate/ })).toBeChecked()
  await expect(page.getByText('Sold out').first()).toBeVisible()
  await expect(page.getByRole('radio', { name: '20 inch, sold out' })).toBeChecked()
  await expect(page.getByRole('button', { name: 'Out of stock' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Increase quantity' })).toBeDisabled()

  await page.setViewportSize({ width: 390, height: 700 })
  await page.goto('/products/genius-weft')
  await expect(page.locator('[data-product-ready="true"]')).toBeVisible()
  await expect(page.locator('.ikona-product-sticky')).toHaveCount(0)
  await page.locator('.ikona-product-buy').evaluate((element) => {
    const box = element.getBoundingClientRect()
    window.scrollTo(0, box.top + window.scrollY + box.height + 24)
  })
  await expect(page.locator('#site-footer')).toBeInViewport()
  await expect(page.locator('.ikona-product-sticky')).toHaveCount(0)

  await page.goto('/products/not-a-product')
  await expect(page.getByRole('heading', { name: 'This page is not available.' })).toBeVisible()
})

test('mobile sticky purchase bar follows the button, footer, and overlays', async ({ page }) => {
  test.setTimeout(60_000)
  await page.setViewportSize({ width: 390, height: 700 })
  await page.goto('/products/genius-weft?shade=shade-001&length=20')
  await expect(page.locator('[data-product-ready="true"]')).toBeVisible()
  const sticky = page.locator('.ikona-product-sticky')
  const buy = page.locator('.ikona-product-purchase .ikona-product-buy').first()
  const reveal = () => buy.evaluate((element) => {
    const box = element.getBoundingClientRect()
    window.scrollTo(0, box.top + window.scrollY + box.height + 24)
  })

  await expect(sticky).toHaveCount(0)
  await expect(buy).toBeVisible()

  await page.evaluate(() => {
    const footer = document.getElementById('site-footer')
    if (footer) {
      footer.style.marginTop = '80rem'
    }
  })
  await reveal()
  await expect(sticky).toBeVisible()
  await expect(sticky).toContainText('Espresso')
  await expect(sticky).toContainText('20')
  await expect(sticky).toContainText('1 pack')
  await expect(sticky).toContainText('£375.00')
  await expect(sticky.getByRole('button', { name: 'Add to basket' })).toBeEnabled()

  await page.getByRole('button', { name: 'Increase quantity' }).evaluate((element) => {
    if (element instanceof HTMLElement) {
      element.click()
    }
  })
  await reveal()
  await expect(sticky).toContainText('2 packs')
  await expect(sticky).toContainText('£750.00')

  await page.getByRole('button', { name: 'Enlarge photograph' }).evaluate((element) => {
    if (element instanceof HTMLElement) {
      element.click()
    }
  })
  await expect(page.getByRole('dialog', { name: 'Photograph' })).toBeVisible()
  await expect(sticky).toHaveCount(0)
  await page.getByRole('button', { name: 'Close' }).click()
  await reveal()
  await expect(sticky).toBeVisible()

  await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(page.getByRole('navigation', { name: 'Mobile' })).toBeVisible()
  await expect(sticky).toHaveCount(0)
  await page.getByRole('button', { name: 'Close menu' }).click()
  await reveal()
  await expect(sticky).toBeVisible()

  await page.locator('#site-footer').evaluate((element) => {
    element.style.marginTop = '0px'
    element.scrollIntoView()
  })
  await expect(page.locator('#site-footer')).toBeInViewport()
  await expect(sticky).toHaveCount(0)

  await page.evaluate(() => window.scrollTo(0, 0))
  await expect(buy).toBeVisible()
  await expect(sticky).toHaveCount(0)

  await page.goto('/products/genius-weft?shade=shade-002&length=20')
  await expect(page.locator('[data-product-ready="true"]')).toBeVisible()
  await page.evaluate(() => {
    const footer = document.getElementById('site-footer')
    if (footer) {
      footer.style.marginTop = '80rem'
    }
  })
  await reveal()
  await expect(sticky).toBeVisible()
  await expect(sticky).toContainText('Dark Chocolate')
  await expect(sticky.getByRole('button', { name: 'Out of stock' })).toBeDisabled()
})
