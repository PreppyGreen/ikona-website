import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { footerGroups, footerHref, legalHref, legalLinks } from '../../shared/content/footer'
import { canonicalEditorialPath, developmentCustomer, developmentCustomerPath, developmentEditorialEnabled, developmentPlannedPaths } from '../../shared/editorial/development'
import { parseEditorialDocument } from '../../shared/editorial/document'
import { readDevelopmentEditorial } from '../../server/utils/editorial-development'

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
    expect(developmentPlannedPaths().has('/shade-match')).toBe(false)
    expect(canonicalEditorialPath('page', 'our-story')).toBe('/about')
    expect(canonicalEditorialPath('guide', 'hair-care')).toBe('/haircare-guide')
    expect(footerGroups.flatMap(group => group.links).find(link => link.label === 'Our story')?.href).toBe('/about')
    expect(footerGroups.flatMap(group => group.links).find(link => link.label === 'Shade match')?.href).toBe('/shade-match')
    const shadeMatch = readFileSync('app/pages/shade-match.vue', 'utf8')
    expect(shadeMatch).not.toContain('useDevelopmentEditorial')
    expect(shadeMatch).not.toContain('createError')
    expect(shadeMatch).not.toContain('ikonaPreview')
    expect(footerGroups.flatMap(group => group.links).find(link => link.label === 'My account')?.href).toBe('/account')
    expect(footerHref({ label: 'Our story', href: '/about' }, null)).toBe('/about')
    expect(legalHref(legalLinks[0], null)).toBe('/privacy-policy')
    expect(legalHref({ id: 'privacy', plannedPath: '/privacy-policy' }, null)).toBeUndefined()
  })

  it('serves the customer page without approval notes', async () => {
    const story = parseEditorialDocument(readFileSync('content/editorial/published/our-story.md', 'utf8'), 'our-story', 'published')
    expect(story?.title).toBe('Where hair becomes iconic.')
    expect(story?.blocks.some(block => block.note)).toBe(false)
    expect(JSON.stringify(story)).not.toContain('Approval record')
    expect(JSON.stringify(story)).not.toContain('company number')
    expect(await readDevelopmentEditorial('page', 'our-story')).toBeNull()
    const quality = parseEditorialDocument(readFileSync('content/editorial/published/hair-quality.md', 'utf8'), 'hair-quality', 'published')
    const methods = quality?.blocks.flatMap(block => block.parts ?? []).find(part => part.type === 'link')
    expect(methods?.href).toBe('editorial:methods')
    expect(await readDevelopmentEditorial('page', 'page-brand')).toBeNull()
    expect(await readDevelopmentEditorial('page', 'professional-access')).toBeNull()
    expect(await readDevelopmentEditorial('landing', 'journal-landing')).toBeNull()
    const journal = parseEditorialDocument(readFileSync('content/editorial/published/journal.md', 'utf8'), 'journal', 'published')
    expect(journal?.title).toBe('The IKONA Journal')
    expect(journal?.relatedArticles).toEqual(['choosing-a-method', 'finding-your-shade', 'hair-care'])
    expect(JSON.stringify(journal)).not.toContain('Grid fixture')
    const article = parseEditorialDocument(readFileSync('content/editorial/published/choosing-a-method.md', 'utf8'), 'choosing-a-method', 'published')
    expect(article?.title).toContain('which extensions are right for you?')
    expect(article?.blocks.some(block => block.note)).toBe(false)
    expect((journal?.relatedArticles ?? []).map(slug => developmentCustomerPath(slug))).toEqual([
      '/journal/choosing-a-method',
      '/journal/finding-your-shade',
      '/haircare-guide',
    ])
    const privacy = parseEditorialDocument(readFileSync('content/editorial/published/privacy-policy.md', 'utf8'), 'privacy-policy', 'published')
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
