import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { footerHref, legalHref } from '../../shared/content/footer'
import { developmentCustomer, developmentCustomerPath, developmentEditorialEnabled, developmentPlannedPaths } from '../../shared/editorial/development'
import { readDevelopmentCards, readDevelopmentEditorial } from '../../server/utils/editorial-development'

describe('development editorial routes', () => {
  it('opens only on the local development server', () => {
    expect(developmentEditorialEnabled(true, 'local')).toBe(true)
    expect(developmentEditorialEnabled(false, 'local')).toBe(false)
    expect(developmentEditorialEnabled(true, 'production')).toBe(false)
    expect(developmentEditorialEnabled(true, 'live')).toBe(false)
    expect(developmentEditorialEnabled(true, 'uat')).toBe(false)
    expect(developmentEditorialEnabled(true, undefined)).toBe(false)
  })

  it('maps implemented customer pages and withholds fixtures', () => {
    expect(developmentCustomer('page', 'our-story')?.path).toBe('/about')
    expect(developmentCustomer('page', 'hair-quality')?.path).toBe('/hair-quality')
    expect(developmentCustomer('guide', 'methods')?.path).toBe('/guides/methods')
    expect(developmentCustomer('guide', 'length')?.path).toBe('/length-guide')
    expect(developmentCustomer('faq', '')?.path).toBe('/faq')
    expect(developmentCustomer('landing', '')?.path).toBe('/journal')
    expect(developmentCustomer('article', 'choosing-a-method')?.path).toBe('/journal/choosing-a-method')
    expect(developmentCustomer('page', 'privacy-policy')?.path).toBe('/privacy-policy')
    expect(developmentCustomer('page', 'page-brand')).toBeNull()
    expect(developmentCustomer('page', 'professional-access')).toBeNull()
    expect(developmentCustomer('landing', 'journal-landing')).toBeNull()
    expect(developmentCustomer('article', 'article-technical')).toBeNull()
    expect(developmentCustomerPath('methods')).toBe('/guides/methods')
    expect(developmentCustomerPath('workflow-test')).toBeNull()
    expect(developmentPlannedPaths().has('/journal')).toBe(true)
    expect(developmentPlannedPaths().has('/account')).toBe(false)
    const openPaths = new Set([...developmentPlannedPaths(), '/account', '/shade-match'])
    expect(footerHref({ label: 'Our story', href: '/#story', plannedPath: '/about' }, developmentPlannedPaths())).toBe('/about')
    expect(footerHref({ label: 'Our story', href: '/#story', plannedPath: '/about' }, null)).toBe('/#story')
    expect(footerHref({ label: 'The journal', href: '/#journal', plannedPath: '/journal' }, developmentPlannedPaths())).toBe('/journal')
    expect(footerHref({ label: 'Shade match', href: '/#shade-match', plannedPath: '/shade-match' }, openPaths)).toBe('/shade-match')
    expect(footerHref({ label: 'My account', plannedPath: '/account' }, developmentPlannedPaths())).toBeUndefined()
    expect(footerHref({ label: 'My account', plannedPath: '/account' }, openPaths)).toBe('/account')
    expect(legalHref({ id: 'privacy', plannedPath: '/privacy-policy' }, developmentPlannedPaths())).toBe('/privacy-policy')
    expect(legalHref({ id: 'cookies', plannedPath: '/cookie-policy' }, developmentPlannedPaths())).toBe('/cookie-policy')
    expect(legalHref({ id: 'privacy', plannedPath: '/privacy-policy' }, null)).toBeUndefined()
  })

  it('serves the customer page without approval notes', async () => {
    const story = await readDevelopmentEditorial('page', 'our-story')
    expect(story?.title).toBe('Where hair becomes iconic.')
    expect(story?.blocks.some(block => block.note)).toBe(false)
    expect(JSON.stringify(story)).not.toContain('Approval record')
    expect(JSON.stringify(story)).not.toContain('company number')
    const quality = await readDevelopmentEditorial('page', 'hair-quality')
    const methods = quality?.blocks.flatMap(block => block.parts ?? []).find(part => part.type === 'link')
    expect(methods?.href).toBe('editorial:methods')
    expect(await readDevelopmentEditorial('page', 'page-brand')).toBeNull()
    expect(await readDevelopmentEditorial('page', 'professional-access')).toBeNull()
    expect(await readDevelopmentEditorial('landing', 'journal-landing')).toBeNull()
    const journal = await readDevelopmentEditorial('landing', '')
    expect(journal?.title).toBe('The IKONA Journal')
    expect(journal?.relatedArticles).toEqual(['choosing-a-method', 'finding-your-shade', 'hair-care'])
    expect(JSON.stringify(journal)).not.toContain('Grid fixture')
    const article = await readDevelopmentEditorial('article', 'choosing-a-method')
    expect(article?.title).toContain('which extensions are right for you?')
    expect(article?.blocks.some(block => block.note)).toBe(false)
    const cards = await readDevelopmentCards(journal?.relatedArticles ?? [])
    expect(cards.map(card => card.href)).toEqual([
      '/journal/choosing-a-method',
      '/journal/finding-your-shade',
      '/haircare-guide',
    ])
    const privacy = await readDevelopmentEditorial('page', 'privacy-policy')
    expect(privacy?.hero).toBeNull()
    const register = privacy?.blocks.flatMap(block => block.parts ?? []).find(part => part.type === 'link' && part.href?.includes('company-information'))
    expect(register?.href).toBe('https://find-and-update.company-information.service.gov.uk/company/17571770')
    const handler = readFileSync('server/api/dev/editorial-presentation.get.ts', 'utf8')
    const body = handler.slice(handler.indexOf('export default'))
    expect(body.indexOf('import.meta.dev')).toBeGreaterThan(-1)
    expect(body.indexOf('import.meta.dev')).toBeLessThan(body.indexOf('readDevelopmentEditorial('))
    const access = readFileSync('server/middleware/editorial-access.ts', 'utf8')
    expect(access).toContain('developmentMedia')
    expect(access).toContain("LOCAL_HOSTS.has(getRequestHost(event, { xForwardedHost: false })")
  })
})
