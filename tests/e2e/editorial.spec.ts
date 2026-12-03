import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

const CLOSED_PATHS = [
  '/journal',
  '/journal/article-technical',
  '/journal/category/category-technical',
  '/guides/guide-methods',
  '/stories/page-brand',
  '/faq',
  '/sitemap.xml',
  '/preview/editorial/journal-landing',
]

function editorEmail() {
  const source = readFileSync('.env', 'utf8')
  const line = source.split('\n').find(entry => entry.startsWith('NUXT_EDITORIAL_EDITORS='))
  return line?.slice('NUXT_EDITORIAL_EDITORS='.length).split(',')[0]?.trim() ?? ''
}

async function signIn(page: import('@playwright/test').Page) {
  const response = await page.request.post('/api/editorial/session', {
    data: { email: editorEmail() },
  })
  expect(response.status(), 'editorial session').toBe(200)
}

test('unpublished editorial routes stay out of public pages and search', async ({ request }) => {
  for (const path of CLOSED_PATHS) {
    const response = await request.get(path)
    expect(response.status(), path).toBe(404)
    const body = await response.text()
    expect(body, path).not.toContain('Technical fixture')
    expect(body, path).not.toContain('Grid fixture')
    expect(body, path).not.toContain('Not published commercial copy')
  }

  const home = await request.get('/')
  expect(home.ok()).toBeTruthy()
  const html = await home.text()
  expect(html).toContain('noindex, nofollow')
  expect(html).not.toContain('href="/journal"')
  expect(html).not.toContain('Grid fixture')
})

test('category navigation and article links stay on the private preview', async ({ page }) => {
  await signIn(page)
  await page.goto('/preview/editorial/journal-landing')
  await expect(page.getByRole('heading', { level: 1, name: 'Journal fixture' })).toBeVisible()
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/)

  const categories = page.getByRole('navigation', { name: 'Categories' })
  await expect(categories.getByRole('link', { name: 'Journal fixture' })).toHaveAttribute('aria-current', 'page')
  const category = categories.getByRole('link', { name: 'Category fixture' })
  await expect(category).toHaveAttribute('href', '/preview/editorial/category-technical')
  await expect(category).not.toHaveAttribute('aria-current', 'page')

  const featured = page.getByRole('heading', { level: 2, name: 'Grid fixture 1' })
  await expect(featured.getByRole('link')).toHaveAttribute('href', '/preview/editorial/article-grid-01')
  await featured.getByRole('link').click()
  await expect(page).toHaveURL(/\/preview\/editorial\/article-grid-01$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Grid fixture 1' })).toBeVisible()
  await expect(page.getByText('Technical fixture. Not published commercial copy.')).toBeVisible()

  await page.goto('/preview/editorial/journal-landing')
  await category.click()
  await expect(page).toHaveURL(/\/preview\/editorial\/category-technical$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Category fixture' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Grid fixture 1' })).toHaveAttribute('href', '/preview/editorial/article-grid-01')
})

test('the approved journal and brand layouts respond at phone and desktop widths', async ({ page }) => {
  await signIn(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/preview/editorial/journal-landing')
  const grid = page.locator('ul.grid').last()
  await expect(grid).toBeVisible()
  const columns = () => grid.evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length)
  expect(await columns()).toBe(1)
  await expect(page.locator('.editorial-feature-title')).toHaveCSS('font-size', '28px')

  await page.setViewportSize({ width: 768, height: 900 })
  expect(await columns()).toBe(2)

  await page.setViewportSize({ width: 1440, height: 900 })
  expect(await columns()).toBe(3)
  await expect(page.locator('.editorial-feature-title')).toHaveCSS('font-size', '36px')
  await expect(page.locator('nuxt-error-overlay, nuxt-error-overlay-badge, nuxt-devtools, devframes-onboard')).toHaveCount(0)

  await page.goto('/preview/editorial/page-brand')
  const reading = page.locator('.ikona-reading').first()
  const wide = page.locator('.editorial-wide')
  await expect(reading).toHaveCSS('max-width', '760px')
  await expect(wide).toHaveCSS('max-width', '1056px')
  const readingBox = await reading.boundingBox()
  const wideBox = await wide.boundingBox()
  const heroBox = await page.locator('.editorial-hero-landscape').boundingBox()
  expect(wideBox?.width ?? 0).toBeGreaterThan(readingBox?.width ?? 0)
  expect(heroBox?.width ?? 0).toBeGreaterThan(readingBox?.width ?? 0)
  const alignment = await page.locator('.editorial-page').evaluate(element => getComputedStyle(element).textAlign)
  expect(alignment).not.toBe('center')
})
