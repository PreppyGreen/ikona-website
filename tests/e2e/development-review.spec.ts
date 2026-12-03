import { mkdirSync } from 'node:fs'
import { expect, test } from '@playwright/test'

const reviewPages = [
  ['/journal', 'journal', 'The IKONA Journal'],
  ['/journal/choosing-a-method', 'choosing-a-method', 'which extensions are right for you?'],
  ['/journal/finding-your-shade', 'finding-your-shade', 'Finding your perfect hair extension shade'],
  ['/journal/caring-for-extensions', 'caring-for-extensions', 'Your essential hair extension care routine'],
  ['/shade-match', 'shade-match', 'Shade match'],
  ['/privacy-policy', 'privacy-policy', 'Privacy policy'],
  ['/terms', 'terms', 'Terms and conditions'],
  ['/cookie-policy', 'cookie-policy', 'Cookie policy'],
] as const

test('new development pages can be reviewed at each width', async ({ page }) => {
  mkdirSync('docs/design/review/development-website', { recursive: true })
  for (const [path, name, title] of reviewPages) {
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toContainText(title)
      if (path === '/shade-match') {
        await expect(page.getByText('Beautiful hair begins with a beautiful blend.')).toBeVisible()
      }
      await expect(page.getByText('Approval notes')).toHaveCount(0)
      await expect(page.getByText('Approval record')).toHaveCount(0)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${path} ${width}`).toBeLessThanOrEqual(1)
      await page.screenshot({
        path: `docs/design/review/development-website/${name}-${width}.png`,
        fullPage: true,
      })
    }
  }
})

test('homepage journal and header navigation open the customer pages', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.locator('#journal').getByRole('link', { name: 'Explore the journal' }).click()
  await expect(page).toHaveURL(/\/journal$/)
  await expect(page.getByRole('heading', { level: 1, name: 'The IKONA Journal' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Wefts, nanos or tapes: which extensions are right for you?' }).first()).toBeVisible()
  await page.getByRole('link', { name: 'Read article' }).first().click()
  await expect(page).toHaveURL(/\/journal\/choosing-a-method$/)
  await page.goto('/shade-match')
  await expect(page.getByRole('link', { name: 'Read the colour guide' })).toHaveAttribute('href', '/colour-guide')
  await page.goto('/cookie-policy')
  await expect(page.getByRole('heading', { level: 2, name: 'Preferences' })).toBeVisible()
})
