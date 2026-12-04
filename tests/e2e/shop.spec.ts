import { mkdirSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { developmentStoreConfigured } from './ci-env'

const store = 'The development store is not available to this job.'

test('shop entrance and collections use retail catalogue data', async ({ page }) => {
  test.skip(!developmentStoreConfigured(), store)
  await page.goto('/shop')
  await expect(page.getByRole('heading', { level: 1, name: 'Discover your perfect extensions' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Explore Genius Wefts' }).first()).toHaveAttribute('href', '/collections/genius-wefts')
  await expect(page.locator('#main').getByRole('link', { name: 'Shop all extensions' })).toHaveAttribute('href', '/collections/hair-extensions')
  await expect(page.getByRole('heading', { name: 'Genius Wefts' })).toBeVisible()
  await expect(page.locator('a[href^="/products/"]')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)

  await page.goto('/collections/hair-extensions')
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  const cards = page.locator('.ikona-shop-card')
  await expect(cards).toHaveCount(3)
  await expect(cards.first().getByRole('link', { name: 'View product' })).toHaveAttribute('href', '/products/genius-weft')
  await expect(page.locator('a[href^="/products/"]')).toHaveCount(3)
  const price = cards.first().locator('.ikona-price')
  await expect(price).toHaveText(/From £\d/)
  await expect(cards.nth(1)).toContainText('Currently unavailable')
  await expect(cards.nth(1).locator('.ikona-price')).toHaveText(/From £\d/)
  const shadeTops = await cards.first().locator('.ikona-shade-preview').evaluateAll(elements => elements.map(element => Math.round(element.getBoundingClientRect().top)))
  expect(shadeTops).toHaveLength(6)
  expect(new Set(shadeTops).size).toBe(1)
  await page.setViewportSize({ width: 320, height: 700 })
  const narrowTops = await cards.first().locator('.ikona-shade-preview').evaluateAll(elements => elements.map(element => Math.round(element.getBoundingClientRect().top)))
  expect(new Set(narrowTops).size).toBe(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)

  await page.goto('/collections/genius-wefts')
  await expect(page.locator('.ikona-shop-card')).toHaveCount(0)
  await expect(page.locator('.ikona-shop-facts')).toBeVisible()
  await expect(page.getByRole('link', { name: 'View product' })).toHaveAttribute('href', '/products/genius-weft')

  await page.goto('/collections/not-a-collection')
  await expect(page.getByRole('heading', { name: 'This page is not available.' })).toBeVisible()
})

test('shop guide cards open the shade and length guides', async ({ page }) => {
  mkdirSync('docs/design/review/development-website', { recursive: true })
  const shade = () => page.getByRole('link', { name: /Explore the shade guide/ })
  const length = () => page.getByRole('link', { name: /Explore the length guide/ })

  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/shop')
    await expect(page.getByRole('heading', { level: 1, name: 'Discover your perfect extensions' })).toBeVisible()
    await expect(shade()).toHaveAttribute('href', '/colour-guide')
    await expect(length()).toHaveAttribute('href', '/length-guide')
    await expect(shade().locator('a, button')).toHaveCount(0)
    await expect(length().locator('a, button')).toHaveCount(0)
    const shadeBox = await shade().boundingBox()
    const lengthBox = await length().boundingBox()
    const wefts = await page.getByRole('heading', { name: 'Genius Wefts' }).boundingBox()
    expect(shadeBox!.y).toBeGreaterThan(0)
    expect(wefts!.y).toBeGreaterThan(lengthBox!.y)
    if (width >= 768) {
      expect(Math.abs(shadeBox!.width - lengthBox!.width)).toBeLessThan(2)
      expect(Math.abs(shadeBox!.y - lengthBox!.y)).toBeLessThan(2)
    }
    else {
      expect(lengthBox!.y).toBeGreaterThan(shadeBox!.y + shadeBox!.height - 1)
    }
    const photos = await page.locator('.ikona-shop-guide-photo').evaluateAll(elements => elements.map(element => {
      const box = element.getBoundingClientRect()
      const images = [...element.querySelectorAll('img')] as HTMLImageElement[]
      return {
        width: Math.round(box.width),
        height: Math.round(box.height),
        complete: images.length > 0 && images.every(image => image.complete && image.naturalWidth > 0),
      }
    }))
    expect(photos).toHaveLength(2)
    expect(photos.every(photo => photo.complete)).toBe(true)
    expect(photos[0]?.width).toBe(photos[1]?.width)
    expect(photos[0]?.height).toBe(photos[1]?.height)
    const lengthSrc = await length().locator('img').getAttribute('src')
    const weftsSrc = await page.locator('.ikona-shop-method-photo').first().locator('img').getAttribute('src')
    expect(lengthSrc).not.toBe(weftsSrc)
    const choice = page.locator('section[aria-labelledby="shop-choice-heading"]')
    await expect(choice.getByRole('heading', { name: 'Beautiful hair begins with the right choice.' })).toBeVisible()
    await expect(choice.getByRole('link', { name: 'Compare extension methods' })).toHaveAttribute('href', '/guides/methods')
    await expect(choice.getByRole('link', { name: 'Find your shade' })).toHaveAttribute('href', '/colour-guide')
    await expect(choice.getByRole('link', { name: 'Hair care guide' })).toHaveAttribute('href', '/haircare-guide')
    const tapes = await page.getByRole('heading', { name: 'Invisi Tapes' }).boundingBox()
    const choiceBox = await choice.boundingBox()
    expect(choiceBox!.y).toBeGreaterThan(tapes!.y)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
    await page.screenshot({
      path: `docs/design/review/development-website/shop-${width}.png`,
      fullPage: true,
    })
  }

  await shade().focus()
  await expect(shade()).toBeFocused()
  await shade().click()
  await expect(page).toHaveURL(/\/colour-guide$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Colour guide' })).toBeVisible()
  const colourCrumbs = page.getByRole('navigation', { name: 'Breadcrumb' })
  await expect(colourCrumbs).toContainText('Home / Shop / Colour guide')
  await expect(colourCrumbs.getByRole('link', { name: 'Shop' })).toHaveAttribute('href', '/shop')
  await page.goto('/shop')
  await length().click()
  await expect(page).toHaveURL(/\/length-guide$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Find your perfect length.' })).toBeVisible()
  const lengthCrumbs = page.getByRole('navigation', { name: 'Breadcrumb' })
  await expect(lengthCrumbs).toContainText('Home / Shop / Length guide')
  await lengthCrumbs.getByRole('link', { name: 'Shop' }).click()
  await expect(page).toHaveURL(/\/shop$/)
  await page.goto('/shop')
  await page.locator('section[aria-labelledby="shop-choice-heading"]').getByRole('link', { name: 'Compare extension methods' }).click()
  await expect(page).toHaveURL(/\/guides\/methods$/)
  const methodsCrumbs = page.getByRole('navigation', { name: 'Breadcrumb' })
  await expect(methodsCrumbs).toContainText('Home / Shop / Extension methods')
  await expect(methodsCrumbs.getByRole('link', { name: 'Shop' })).toHaveAttribute('href', '/shop')
  await page.goto('/shop')
  await page.locator('section[aria-labelledby="shop-choice-heading"]').getByRole('link', { name: 'Find your shade' }).click()
  await expect(page).toHaveURL(/\/colour-guide$/)
  await page.goto('/shop')
  await page.locator('section[aria-labelledby="shop-choice-heading"]').getByRole('link', { name: 'Hair care guide' }).click()
  await expect(page).toHaveURL(/\/haircare-guide$/)
  const careCrumbs = page.getByRole('navigation', { name: 'Breadcrumb' })
  await expect(careCrumbs).toContainText('Home / Shop / Hair care guide')
  await expect(careCrumbs.getByRole('link', { name: 'Shop' })).toHaveAttribute('href', '/shop')
})
