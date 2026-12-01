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
    const publishedCollections = new Set([
      '/collections/hair-extensions',
      '/collections/genius-wefts',
      '/collections/nano-extensions',
      '/collections/invisi-tapes',
    ])
    for (const link of published) {
      if (link.href) {
        const allowed = link.href === '/' || link.href === '/professionals' || link.href.startsWith('/#') || publishedCollections.has(link.href)
        expect(allowed, link.label).toBe(true)
        if ('plannedPath' in link && link.plannedPath) {
          expect(link.href, link.label).not.toBe(link.plannedPath)
        }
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
    expect(footer).not.toMatch(/href="\/(shop|journal|account|basket|privacy|terms|contact|faq)/)
  })
})
