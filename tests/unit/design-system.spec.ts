import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { formatGbp } from '../../shared/design/price'
import { designShowcaseEnabled } from '../../shared/design/showcase'

describe('design tokens', () => {
  const css = readFileSync('app/assets/css/main.css', 'utf8')

  it('keeps the brand palette and the accessible secondary text colour', () => {
    for (const hex of ['#400d18', '#28080e', '#e3c99b', '#f5ebdd', '#faf7f2', '#ebe1d5', '#d9cfc3', '#241d1c', '#726762', '#675c54']) {
      expect(css).toContain(hex)
    }
  })

  it('self-hosts Montserrat and Cormorant Garamond and does not call a third-party font host', () => {
    expect(css).toContain('Montserrat')
    expect(css).toContain('../fonts/montserrat-latin-200.woff2')
    expect(css).not.toContain('montserrat-latin-200-italic')
    expect(css).toContain('../fonts/montserrat-latin-300.woff2')
    expect(css).toContain('../fonts/montserrat-latin-300-italic.woff2')
    expect(css).toContain('../fonts/montserrat-latin-400.woff2')
    expect(css).toContain('../fonts/montserrat-latin-500.woff2')
    expect(css).not.toContain('montserrat-latin-700')
    expect(css).toContain('Cormorant Garamond')
    expect(css).toContain('../fonts/cormorant-garamond-latin-400.woff2')
    expect(css).toContain('../fonts/cormorant-garamond-latin-500.woff2')
    expect(css).toContain('../fonts/cormorant-garamond-latin-500-italic.woff2')
    expect(css).toContain('font-style: italic')
    expect(css).not.toContain('cormorant-garamond-latin-700')
    expect(css).not.toContain('montserrat-latin-400-italic')
    expect(css).toContain('Iowan Old Style')
    expect(css).toContain('IKONA Serif Fallback')
    expect(css).toContain('IKONA Sans Fallback')
    expect(css).toContain('size-adjust: 87.5%')
    expect(css).toContain('size-adjust: 107.8%')
    expect(css).toContain('size-adjust: 112.1%')
    expect(css).toContain('font-synthesis: none')
    expect(css).toContain('font-display: swap')
    expect(css).not.toContain('font-display: optional')
    const app = readFileSync('app/app.vue', 'utf8')
    expect(app).toContain('montserrat-latin-300.woff2')
    expect(app).toContain('montserrat-latin-300-italic.woff2')
    expect(app).toContain('montserrat-latin-400.woff2')
    expect(app).toContain('montserrat-latin-500.woff2')
    expect(app).toContain('cormorant-garamond-latin-500.woff2')
    expect(app).not.toContain('montserrat-latin-200.woff2')
    expect(app).not.toContain('cormorant-garamond-latin-400.woff2')
    expect(app).not.toContain('cormorant-garamond-latin-500-italic.woff2')
    expect(css).toContain('#fff1d8')
    expect(css).toContain('letter-spacing: 0.08em')
    expect(css).toContain('.professionals-process .editorial-process-index')
    expect(css).toContain('220ms ease')
    expect(css).toContain('(hover: hover) and (pointer: fine)')
    expect(css).toContain('prefers-reduced-motion: reduce')
    expect(css).not.toContain('fonts.googleapis')
    expect(css).not.toContain('fonts.gstatic')
    expect(readFileSync('app/assets/fonts/Montserrat-OFL.txt', 'utf8')).toContain('SIL Open Font License')
    const cormorantLicence = readFileSync('app/assets/fonts/CormorantGaramond-OFL.txt', 'utf8')
    expect(cormorantLicence).toContain('SIL Open Font License')
    expect(cormorantLicence).toContain('Cormorant Project Authors')
  })

  it('does not hard-code a colour in a shared component', () => {
    const files = readdirSync('app/components/ui').filter(file => file.endsWith('.vue'))
    expect(files.length).toBeGreaterThan(10)
    for (const file of files) {
      expect(readFileSync(`app/components/ui/${file}`, 'utf8')).not.toMatch(/#[0-9a-fA-F]{3,8}/)
    }
  })
})

describe('price display', () => {
  it('formats a Shopify decimal amount and refuses to invent one', () => {
    expect(formatGbp('375.00')).toBe('£375.00')
    expect(formatGbp('337.50')).toBe('£337.50')
    expect(formatGbp('1000.00')).toBe('£1,000.00')
    expect(formatGbp('10.1')).toBeNull()
    expect(formatGbp('10%')).toBeNull()
  })
})

describe('design showcase', () => {
  it('is available only while the Nuxt development server is running', () => {
    expect(designShowcaseEnabled(true)).toBe(true)
    expect(designShowcaseEnabled(false)).toBe(false)
  })

  it('fails closed outside development and stays out of the index', () => {
    const page = readFileSync('app/pages/dev/design-system.vue', 'utf8')
    expect(page).toContain('designShowcaseEnabled(import.meta.dev)')
    expect(page).toContain('noindex, nofollow')
    expect(page).toContain('IkonaHeroHeading')
    expect(page).toContain('ikona-hero-mobile')
    const hero = readFileSync('app/components/ui/IkonaHeroHeading.vue', 'utf8')
    expect(hero).toContain('ikona-hero-line')
    expect(hero).toContain('Where hair ')
    expect(hero).toContain('becomes ')
    expect(hero).toContain('ikona-hero-accent')
    expect(hero).toContain('iconic.')
    expect(page).toContain('ikona-nav-professional')
    expect(page).toContain('label="Search"')
    expect(page).toContain('label="Account"')
    expect(page).toContain('label="Basket"')
    expect(page).toContain('BrandLogo')
    expect(page).toContain('data-state="hover"')
    expect(page).toContain('data-state="active"')
    expect(page).toContain('data-state="focus"')
    expect(page).toContain('Shared storefront footer')
    expect(page).not.toContain('Logo file outstanding')
    expect(page).not.toContain('href="/shop"')
  })
})

describe('logo', () => {
  it('outlines the landing-page wordmarks and keeps the colour in the files', () => {
    const header = readFileSync('app/components/SiteHeader.vue', 'utf8')
    const footer = readFileSync('app/components/SiteFooter.vue', 'utf8')
    expect(header).toContain('aria-current')
    expect(header).toContain('variant="compact" tone="champagne"')
    expect(header).not.toContain('Logo to be supplied')
    expect(footer).toContain('variant="stacked" tone="burgundy"')

    const read = (name: string) => readFileSync(`public/brand/ikona-wordmark-${name}.svg`, 'utf8')
    const compactChampagne = read('compact-champagne')
    const compactBurgundy = read('compact-burgundy')
    const stackedChampagne = read('stacked-champagne')
    const stackedBurgundy = read('stacked-burgundy')
    for (const file of [compactChampagne, compactBurgundy, stackedChampagne, stackedBurgundy]) {
      expect(file).not.toContain('font-family')
      expect(file).not.toContain('<text')
      expect(file).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 /)
    }
    expect(compactChampagne).toContain('fill="#E8C28F"')
    expect(stackedBurgundy).toContain('fill="#400D18"')
    expect(compactChampagne.replace('#E8C28F', '#400D18')).toBe(compactBurgundy)
    expect(stackedChampagne.replace('#E8C28F', '#400D18')).toBe(stackedBurgundy)
    const compactPath = compactChampagne.match(/d="([^"]+)"/)?.[1]
    expect(compactPath && compactPath.length).toBeGreaterThan(500)
    expect(stackedChampagne).toContain(`d="${compactPath}`)
  })
})
