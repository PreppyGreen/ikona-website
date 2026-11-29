import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { formatGbp } from '../../shared/design/price'
import { designShowcaseEnabled } from '../../shared/design/showcase'

describe('design tokens', () => {
  const css = readFileSync('app/assets/css/main.css', 'utf8')

  it('keeps the brand palette and the accessible secondary text colour', () => {
    for (const hex of ['#400d18', '#28080e', '#e3c99b', '#faf7f2', '#ebe1d5', '#d9cfc3', '#241d1c', '#726762', '#675c54']) {
      expect(css).toContain(hex)
    }
  })

  it('uses the existing system fonts and does not load a third-party font', () => {
    expect(css).toContain('Iowan Old Style')
    expect(css).toContain('Avenir Next')
    expect(css).not.toContain('fonts.googleapis')
    expect(css).not.toContain('fonts.gstatic')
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
    expect(page).not.toContain('href="/shop"')
  })
})
