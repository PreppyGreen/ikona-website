import { expect, test } from '@playwright/test'

test('draft homepage shell is usable on a phone and with a keyboard', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text())
    }
  })

  await page.goto('/')
  await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__)
  await expect(page.getByRole('heading', { level: 1, name: 'Where hair becomes iconic.' })).toBeVisible()
  await expect(page.getByText('Proposed copy, subject to approval.')).toBeVisible()
  await expect(page.locator('a[href="/shop"]')).toHaveCount(0)

  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#main')).toBeFocused()

  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(page.getByRole('navigation', { name: 'Mobile' })).toBeVisible()
  await page.getByRole('button', { name: 'Close menu' }).click()
  await expect(page.getByRole('navigation', { name: 'Mobile' })).toBeHidden()

  expect(errors).toEqual([])
})
