import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

const CLOSED_PATHS = [
  '/journal/article-technical',
  '/journal/category/category-technical',
  '/guides/guide-methods',
  '/stories/page-brand',
  '/stories/professional-access',
  '/sitemap.xml',
  '/preview/editorial/journal-landing',
  '/preview/editorial/our-story',
]

const CUSTOMER_EDITORIAL_PATHS = [
  ['/about', 'Where hair becomes iconic.'],
  ['/stories/our-story', 'Where hair becomes iconic.'],
  ['/hair-quality', 'Beautiful hair begins with quality.'],
  ['/stories/hair-quality', 'Beautiful hair begins with quality.'],
  ['/guides/methods', 'Three methods. Endless possibilities.'],
  ['/length-guide', 'Find your perfect length.'],
  ['/guides/length', 'Find your perfect length.'],
  ['/colour-guide', 'Colour guide'],
  ['/guides/colour', 'Colour guide'],
  ['/haircare-guide', 'Hair care guide'],
  ['/guides/hair-care', 'Hair care guide'],
  ['/faq', 'Frequently asked questions'],
  ['/delivery-returns', 'Delivery and returns'],
  ['/stories/delivery-returns', 'Delivery and returns'],
  ['/contact', 'Contact us'],
  ['/stories/contact', 'Contact us'],
  ['/journal', 'The IKONA Journal'],
  ['/journal/choosing-a-method', 'Wefts, nanos or tapes: which extensions are right for you?'],
  ['/journal/finding-your-shade', 'Finding your perfect hair extension shade'],
  ['/shade-match', 'Shade match'],
  ['/privacy-policy', 'Privacy policy'],
  ['/terms', 'Terms and conditions'],
  ['/cookie-policy', 'Cookie policy'],
] as const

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

  const moved = await request.get('/journal/caring-for-extensions', { maxRedirects: 0 })
  expect(moved.status()).toBe(301)
  expect(moved.headers().location).toContain('/haircare-guide')

  const home = await request.get('/')
  expect(home.ok()).toBeTruthy()
  const html = await home.text()
  expect(html).toContain('noindex, nofollow')
  expect(html).toContain('href="/journal"')
  expect(html).toContain('href="/journal/choosing-a-method"')
  expect(html).toContain('href="/about"')
  expect(html).toContain('href="/hair-quality"')
  expect(html).toContain('href="/shade-match"')
  expect(html).not.toContain('Grid fixture')
  expect(html).not.toContain('Approval notes')

  for (const [path, title] of CUSTOMER_EDITORIAL_PATHS) {
    const response = await request.get(path)
    expect(response.status(), path).toBe(200)
    expect(response.headers()['x-robots-tag'] ?? '', path).toContain('noindex')
    expect(response.headers()['cache-control'] ?? '', path).toContain('private')
    const body = await response.text()
    expect(body, path).toContain(title)
    if (path === '/journal/choosing-a-method' || path === '/hair-quality') {
      expect(body, path).toContain('href="/guides/methods"')
    }
    if (path.startsWith('/journal/')) {
      const crumbs = body.match(/aria-label="Breadcrumb"[\s\S]*?<\/nav>/)?.[0] ?? ''
      expect(crumbs, path).toContain('href="/journal"')
      expect(crumbs, path).toContain('The IKONA Journal')
      expect(crumbs, path).toContain(title)
      expect(crumbs, path).not.toMatch(/>Journal</)
    }
    if (path === '/journal') {
      const crumbs = body.match(/aria-label="Breadcrumb"[\s\S]*?<\/nav>/)?.[0] ?? ''
      expect(crumbs, path).toContain('Home')
      expect(crumbs, path).toContain('The IKONA Journal')
      expect(crumbs, path).not.toMatch(/>Journal</)
    }
    if (path === '/privacy-policy' || path === '/terms' || path === '/cookie-policy') {
      expect(body, path).toContain('editorial-aligned')
      expect(body, path).not.toContain('editorial-hero')
    }
    if (path === '/faq') {
      expect(body, path).not.toContain('Shop the collection')
      expect(body, path).not.toContain('editorial-cta')
    }
    if (path === '/delivery-returns' || path === '/stories/delivery-returns' || path === '/contact' || path === '/stories/contact' || path === '/faq') {
      const crumbs = body.match(/aria-label="Breadcrumb"[\s\S]*?<\/nav>/)?.[0] ?? ''
      expect(crumbs, path).toContain('Home')
      expect(crumbs, path).toContain(title)
      expect(crumbs, path).not.toContain('Stories')
      expect(crumbs, path).not.toContain('Customer care')
    }
    expect(body, path).toContain('noindex, nofollow')
    expect(body, path).not.toContain('Approval notes')
    expect(body, path).not.toContain('Approval record')
    expect(body, path).not.toContain('These notes are for review')
    expect(body, path).not.toContain('Technical fixture. Not published commercial copy.')
  }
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

test('guide pages keep a readable comparison, contents, and collection cards', async ({ page, request }) => {
  await signIn(page)
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

  for (const width of [320, 375, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/preview/editorial/methods')
    await expect(page.getByRole('heading', { level: 1, name: 'Three methods. Endless possibilities.' })).toBeVisible()
    await expect(page.getByText('Beautiful length. Statement volume.')).toBeVisible()
    expect(await overflow(), `${width}px methods`).toBeLessThanOrEqual(1)
  }

  await page.setViewportSize({ width: 320, height: 700 })
  const comparison = page.locator('.editorial-comparison')
  const box = await comparison.boundingBox()
  expect(box?.width ?? 0).toBeLessThanOrEqual(320)
  await expect(page.getByRole('link', { name: 'Explore the collection' })).toHaveAttribute('href', '/collections/hair-extensions')
  await expect(page.getByRole('link', { name: 'Explore Genius Wefts' })).toHaveAttribute('href', '/collections/genius-wefts')
  const opened = await request.get('/api/editorial/media/genius-weft-primary')
  expect(opened.status()).toBe(200)
  expect(opened.headers()['content-type']).toContain('image/jpeg')
  expect(opened.headers()['cache-control']).toMatch(/no-store/)
  await expect(page.getByRole('link', { name: 'Explore Nanos' })).toHaveAttribute('href', '/collections/nano-extensions')
  await expect(page.getByRole('link', { name: 'Explore Invisi Tapes' })).toHaveAttribute('href', '/collections/invisi-tapes')
  await expect(page.getByText('What is not included')).toHaveCount(0)
  await page.getByText('Approval notes').click()
  await expect(page.locator('.editorial-review')).toContainText('Application technique')

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/preview/editorial/length')
  expect(await page.locator('.editorial-length-cards').evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length)).toBe(3)
  await expect(page.getByText('Illustrative length guide.')).toBeVisible()
  await expect(page.getByText('Approximately 51 cm.')).toBeVisible()
  await expect(page.getByText('Approximately 56 cm.')).toBeVisible()
  await expect(page.getByText('Approximately 61 cm.')).toBeVisible()
  await expect(page.getByText('85 g per pack')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Understanding pack weights' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Shop hair extensions' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Find your perfect length', exact: true })).toHaveCount(0)
  await expect(page.getByText('Explore the collection and choose the length that feels like you.')).toHaveCount(0)
  await expect(page.getByText('The price there is the price charged.')).toHaveCount(0)
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Length guide')

  await page.goto('/preview/editorial/our-story')
  await expect(page.getByText('Draft')).toHaveCount(0)
  await expect(page.getByText(/Updated/)).toHaveCount(0)
  await expect(page.locator('.editorial-prose').getByText('17571770')).toHaveCount(0)
  await expect(page.getByText('Approval notes')).toBeVisible()
  await page.getByText('Approval notes').click()
  await expect(page.locator('.editorial-review')).toContainText('17571770')
  await expect(page.getByText('What is withheld')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Shop the collection' })).toHaveAttribute('href', '/shop')
  await expect(page.getByText('More than hair. A signature of who you are.')).toHaveCount(1)
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Home / Our story')

  await page.goto('/preview/editorial/hair-quality')
  await expect(page.getByText(/Updated/)).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Discover your shade' })).toHaveAttribute('href', '/shade-match')

  await page.goto('/preview/editorial/professional-access')
  const apply = page.locator('#main').getByRole('link', { name: 'Apply for professional access' })
  await expect(apply.first()).toHaveAttribute('href', '/professionals/apply')
  await expect(page.getByRole('heading', { name: 'Exclusive professional pricing.' })).toBeVisible()
  await expect(page.locator('.editorial-header-actions').getByRole('link', { name: 'Already registered? Sign in' })).toHaveAttribute('href', '/account/login')
  await expect(page.locator('#main img[alt*="salon"]')).toHaveCount(1)
  await expect(page.getByText(/Updated/)).toHaveCount(0)
})

test('journal categories, article metadata, and customer care stay within the approved facts', async ({ page }) => {
  test.setTimeout(90_000)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/journal')
  const articles = page.getByRole('navigation', { name: 'Articles' })
  await expect(articles.getByRole('link', { name: 'Inspiration' })).toHaveCount(0)
  await expect(articles.getByRole('link', { name: 'Colour', exact: true })).toHaveCount(0)
  const shade = articles.getByRole('link', { name: 'Shade matching' })
  await shade.focus()
  await expect(shade).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/journal\?topic=colour$/)
  await expect(page.getByRole('heading', { name: 'Finding your perfect hair extension shade' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Wefts, nanos or tapes: which extensions are right for you?' })).toHaveCount(0)

  await page.goto('/journal?topic=inspiration')
  await expect(articles.getByRole('link', { name: 'All articles' })).toHaveAttribute('aria-current', 'page')
  const grid = page.locator('.editorial-card-grid')
  await expect(grid).toHaveAttribute('data-columns', 'pair')
  expect(await grid.evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length)).toBe(2)

  await page.goto('/journal/choosing-a-method')
  await expect(page.getByText(/^Published /)).toHaveCount(0)
  await expect(page.getByText(/Updated /)).toHaveCount(1)
  await expect(page.locator('.editorial-header .ikona-reading')).toHaveCount(0)
  await expect(page.locator('.editorial-hero-landscape')).toHaveCSS('max-width', 'none')
  const related = page.locator('section[aria-labelledby="related-articles"] .editorial-card-grid')
  await expect(related).toHaveAttribute('data-columns', 'pair')
  expect(await related.evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length)).toBe(2)

  await page.goto('/journal/finding-your-shade')
  const close = page.locator('.article-close')
  await expect(close.getByRole('heading', { name: 'Become iconic with IKONA' })).toBeVisible()
  await expect(close.getByRole('link', { name: 'Shop the collection' })).toHaveAttribute('href', '/shop')
  await expect(page.locator('.editorial-cta')).toHaveCount(0)

  await page.goto('/contact')
  await expect(page.locator('#care-customer')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Order enquiries' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Professional enquiries' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Shop the collection' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'The company' })).toHaveCount(0)
  await expect(page.getByText('Development photograph. Not the registered office.')).toHaveCount(0)
  await expect(page.getByLabel('Name')).toBeVisible()
  await expect(page.getByLabel('Email address')).toBeVisible()
  await expect(page.getByLabel('Order reference')).toBeVisible()
  await expect(page.getByLabel('Message')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Send message' })).toBeVisible()
  const care = page.locator('.care-copy')
  const deliveryLink = care.getByRole('link', { name: 'Delivery and returns' })
  await deliveryLink.focus()
  await expect(deliveryLink).toBeFocused()
  await expect(deliveryLink).toHaveAttribute('href', '/delivery-returns')
  await expect(care.getByRole('link', { name: 'Frequently asked questions' })).toHaveAttribute('href', '/faq')
  await expect(care.getByRole('link', { name: 'Hair care guide' })).toHaveAttribute('href', '/haircare-guide')
  await expect(care.getByRole('link', { name: 'My account' })).toHaveAttribute('href', '/account')
  await expect(care.getByRole('link', { name: 'Professional access' })).toHaveAttribute('href', '/professionals')
  const figure = await page.locator('.care-figure').boundingBox()
  const copy = await page.locator('.care-copy').boundingBox()
  expect(figure!.x).toBeGreaterThan(copy!.x)
  expect(figure!.width).toBeLessThanOrEqual(352)

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/contact')
  const narrowFigure = await page.locator('.care-figure').boundingBox()
  const narrowCopy = await page.locator('.care-copy').boundingBox()
  expect(narrowFigure!.y).toBeGreaterThan(narrowCopy!.y)

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/delivery-returns')
  await expect(page.locator('.editorial-hero-landscape')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Delivery', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Returns', exact: true })).toBeVisible()
  await expect(page.getByText('VAT')).toHaveCount(0)
  await expect(page.locator('#main').getByRole('link', { name: 'Contact us' })).toHaveAttribute('href', '/contact')
  const dispatch = page.locator('summary', { hasText: 'Dispatch times' })
  await dispatch.focus()
  await expect(dispatch).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByText('A dispatch time has not been published.')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
})
