import { expect, test } from '@playwright/test'

test('development design system can be reviewed without leaving the draft shop', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text())
    }
  })

  await page.goto('/dev/design-system')
  await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__)
  await page.evaluate(() => document.fonts.load('400 16px "Cormorant Garamond"'))
  await page.evaluate(() => document.fonts.ready)
  await expect(page.getByRole('heading', { level: 1, name: 'Design system' })).toBeVisible()
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/)
  await expect(page.locator('a[href="/shop"]')).toHaveCount(0)

  await page.setViewportSize({ width: 1280, height: 900 })
  const desktopHero = page.locator('[data-hero="desktop"] .ikona-hero')
  await expect(desktopHero).toBeVisible()
  expect(await desktopHero.evaluate(element => getComputedStyle(element).fontFamily)).toContain('Cormorant Garamond')
  expect(await desktopHero.evaluate(element => getComputedStyle(element).fontWeight)).toBe('400')
  const desktopTops = await desktopHero.locator('.ikona-hero-line').evaluateAll(lines => lines.map(line => line.getBoundingClientRect().top))
  expect(desktopTops[1]).toBeGreaterThan((desktopTops[0] ?? 0) + 8)
  expect(await desktopHero.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
  expect(await page.locator('[data-hero="mobile"] .ikona-hero-line').first().evaluate(element => getComputedStyle(element).display)).toBe('inline')
  expect(await page.locator('[data-hero="mobile"] .ikona-hero').evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)

  await expect(page.getByRole('navigation', { name: 'Desktop header specimen' }).locator('button')).toHaveText([
    'Shop',
    'Shade match',
    'Journal',
    'Our story',
    'Professional access',
  ])
  expect(await page.locator('.ikona-header nav .ikona-nav').first().evaluate(element => getComputedStyle(element).fontSize)).toBe('12px')
  expect(await page.locator('.ikona-nav').first().evaluate(element => getComputedStyle(element).fontFamily)).toContain('Montserrat')
  expect(await page.locator('.ikona-nav').first().evaluate(element => getComputedStyle(element).textTransform)).toBe('uppercase')
  expect(await page.locator('.ikona-nav-professional').first().evaluate(element => getComputedStyle(element).borderTopWidth)).toBe('1px')
  await expect(page.getByRole('button', { name: 'Search' }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Account' }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Basket' }).first()).toBeVisible()

  await page.getByRole('radio', { name: /Chestnut/ }).check()
  await expect(page.getByRole('radio', { name: /Chestnut/ })).toBeChecked()
  await page.getByRole('button', { name: 'Increase quantity' }).click()
  await expect(page.getByLabel('Quantity')).toHaveValue('2')

  await page.getByRole('button', { name: 'Open example dialog' }).click()
  const dialog = page.getByRole('dialog', { name: 'Shade guidance' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(dialog).toBeHidden()

  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.locator('[data-hero="responsive"]').evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
  await expect(page.getByRole('button', { name: 'Add to basket' }).first()).toBeVisible()
  const box = await page.getByRole('button', { name: 'Add to basket' }).first().boundingBox()
  expect(box?.height).toBeGreaterThanOrEqual(44)

  expect(errors).toEqual([])
})
