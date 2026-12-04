import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { socialProfiles } from '../../shared/brand/social'
import { company, footerGroups, legalLinks, strapline } from '../../shared/content/footer'

const published = [...footerGroups.flatMap(group => group.links), ...legalLinks]

describe('footer configuration', () => {
  it('uses the confirmed profiles and withholds an unconfirmed VAT number', () => {
    expect(strapline).toBe('Where hair becomes iconic.')
    expect(socialProfiles.map(profile => profile.label)).toEqual([
      'Follow IKONA on Instagram',
      'Follow IKONA on Facebook',
      'Follow IKONA on TikTok',
    ])
    expect(socialProfiles.map(profile => profile.href)).toEqual([
      'https://www.instagram.com/IKONAHairUK/',
      'https://www.facebook.com/profile.php?id=61596506909114',
      'https://www.tiktok.com/@ikonahairuk',
    ])
    expect(company.legalName).toBe('IKONA Hair Limited')
    expect(company.registeredName).toBe('IKONA HAIR LIMITED')
    expect(company.jurisdiction).toBe('Registered in England and Wales.')
    expect(company.companyNumber).toBe('17571770')
    expect(company.companiesHouseUrl).toBe('https://find-and-update.company-information.service.gov.uk/company/17571770')
    expect(company.vatNumber).toBeNull()
    expect(company.jurisdiction.toLowerCase()).not.toContain('return')
  })

  it('renders published homepage sections and keeps planned routes out of the markup', () => {
    const publishedDestinations = new Set([
      '/',
      '/professionals',
      '/professionals/apply',
      '/collections/hair-extensions',
      '/collections/genius-wefts',
      '/collections/nano-extensions',
      '/collections/invisi-tapes',
      '/colour-guide',
      '/length-guide',
      '/contact',
      '/delivery-returns',
      '/faq',
      '/haircare-guide',
      '/account',
      '/about',
      '/journal',
      '/privacy-policy',
      '/terms',
      '/cookie-policy',
    ])
    for (const link of published) {
      if (link.href) {
        expect(publishedDestinations.has(link.href), link.label).toBe(true)
      }
    }
    const footer = readFileSync('app/components/SiteFooter.vue', 'utf8')
    expect(footer).toContain('variant="stacked" tone="burgundy"')
    expect(footer).toContain('v-if="company.vatNumber"')
    expect(footer).not.toContain('plannedPath')
    expect(footer).not.toContain('The IKONA List')
    expect(footer).not.toContain('companiesHouseUrl')
    expect(footer).not.toContain('find-and-update.company-information')
    expect(footer).toContain('shared/brand/social')
    expect(footer).not.toMatch(/href="\/(shop|basket)/)
  })
})
