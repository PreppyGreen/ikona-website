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
  await expect(page.getByRole('heading', { level: 1, name: 'Design system' })).toBeVisible()
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/)
  await expect(page.locator('a[href="/shop"]')).toHaveCount(0)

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
  await expect(page.getByRole('button', { name: 'Add to basket' }).first()).toBeVisible()
  const box = await page.getByRole('button', { name: 'Add to basket' }).first().boundingBox()
  expect(box?.height).toBeGreaterThanOrEqual(44)

  expect(errors).toEqual([])
})
