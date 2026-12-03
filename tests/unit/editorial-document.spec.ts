import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { catalogueName, editorialBlocks, editorialHref, parseEditorialDocument } from '../../shared/editorial/document'
import { publishedSource } from '../../shared/editorial/published'

const article = readFileSync('content/editorial/private/article-technical.md', 'utf8')

describe('editorial documents', () => {
  it('reads a private fixture and drops unsafe links and markup', () => {
    const document = parseEditorialDocument(article, 'article-technical')
    expect(document?.kind).toBe('article')
    expect(document?.status).toBe('draft')
    expect(document?.seoTitle).toBe('Article fixture')
    expect(document?.relatedProducts).toEqual(['genius-weft'])
    expect(editorialHref('javascript:alert(1)')).toBeNull()
    expect(editorialHref('/shop')).toBe('/shop')
    const blocks = editorialBlocks('## Heading\n\n<script>alert(1)</script>\n\nSee the [shop](/shop) and [script](javascript:alert(1)).')
    expect(blocks.some(block => JSON.stringify(block).includes('<script>'))).toBe(false)
    expect(JSON.stringify(blocks)).toContain('/shop')
    expect(JSON.stringify(blocks)).not.toContain('javascript:')
    expect(parseEditorialDocument(article.replace('draft: true', 'draft: false'), 'article-technical')).toBeNull()
    const guide = parseEditorialDocument(readFileSync('content/editorial/private/guide-methods.md', 'utf8'), 'guide-methods')
    expect(guide?.blocks.some(block => block.type === 'table')).toBe(true)
    expect(guide?.blocks.some(block => block.type === 'steps')).toBe(true)
    expect(guide?.blocks.some(block => block.type === 'figure')).toBe(true)
    expect(catalogueName('genius-weft')).toBe('Genius Weft')
    expect(catalogueName('genius-wefts')).toBe('Genius Wefts')
    expect(catalogueName('hair-extensions')).toBe('All hair extensions')
    const care = parseEditorialDocument(readFileSync('content/editorial/private/faq-care.md', 'utf8'), 'faq-care')
    expect(care?.hero).toBeNull()
    expect(care?.groups).toHaveLength(2)
  })

  it('keeps the Phase 5D drafts private and unanswered where approval is missing', () => {
    const slugs = ['our-story', 'hair-quality', 'methods', 'length', 'colour', 'hair-care', 'delivery-returns', 'contact', 'professional-access', 'customer-care']
    for (const slug of slugs) {
      const source = readFileSync(`content/editorial/private/${slug}.md`, 'utf8')
      const document = parseEditorialDocument(source, slug)
      expect(document?.status, slug).toBe('draft')
      expect(document?.title, slug).toBeTruthy()
      expect(source.startsWith('---\n'), slug).toBe(true)
      expect(source).toContain('draft: true')
      expect(source).not.toMatch(/href=["']\/(about|contact|faq|haircare-guide|length-guide|delivery-returns)/)
    }
    const care = parseEditorialDocument(readFileSync('content/editorial/private/hair-care.md', 'utf8'), 'hair-care')
    expect(care?.blocks.some(block => JSON.stringify(block).toLowerCase().includes('not approved'))).toBe(true)
    const questions = parseEditorialDocument(readFileSync('content/editorial/private/customer-care.md', 'utf8'), 'customer-care')
    expect(questions?.groups.map(group => group.title)).toEqual(['Your order', 'The collection', 'Professional access'])
    expect(JSON.stringify(questions?.groups)).toContain('not been approved')
  })

  it('keeps fixture routes out of the public templates', () => {
    const journal = readFileSync('app/pages/journal/index.vue', 'utf8')
    const published = readFileSync('app/components/editorial/EditorialPublished.vue', 'utf8')
    const prose = readFileSync('app/components/editorial/EditorialRichText.vue', 'utf8')
    expect(journal).toContain('kind="landing"')
    expect(published).toContain('statusCode: 404')
    expect(published).toContain(':fixture="false"')
    expect(prose).not.toContain('v-html')
  })

  it('renders a published record only when it is approved for the public collection', () => {
    const source = article
      .replace('status: draft', 'status: published')
      .replace('draft: true', 'draft: false')
    expect(parseEditorialDocument(source, 'article-technical', 'published')?.status).toBe('published')
    expect(parseEditorialDocument(article, 'article-technical', 'published')).toBeNull()
    const rebuilt = publishedSource({
      title: 'Article fixture',
      description: 'Technical description',
      introduction: 'Technical introduction',
      draft: false,
      kind: 'article',
      status: 'published',
      hero: 'shade',
      slug: 'article-technical',
      updatedAt: '2026-12-03',
      body: 'Visible paragraph.\n\n<script>alert(1)</script>',
      seoTitle: '<script>',
    })
    const parsed = parseEditorialDocument(rebuilt, 'article-technical', 'published')
    expect(parsed?.blocks.some(block => block.type === 'paragraph')).toBe(true)
    expect(JSON.stringify(parsed?.blocks)).not.toContain('<script>')
    expect(rebuilt).not.toContain('seoTitle')
  })

  it('separates editorial notes, length marks, and the approved calls to action', () => {
    const noted = editorialBlocks('Visible.\n\n:::note\n\n## Withheld\n\nNot approved.\n\n:::\n\n:::lengths')
    expect(noted.find(block => block.type === 'paragraph')?.note).toBeUndefined()
    expect(noted.find(block => block.type === 'heading')?.note).toBe(true)
    expect(noted.some(block => block.type === 'lengths')).toBe(true)
    const length = parseEditorialDocument(readFileSync('content/editorial/private/length.md', 'utf8'), 'length')
    const methods = parseEditorialDocument(readFileSync('content/editorial/private/methods.md', 'utf8'), 'methods')
    const story = parseEditorialDocument(readFileSync('content/editorial/private/our-story.md', 'utf8'), 'our-story')
    const quality = parseEditorialDocument(readFileSync('content/editorial/private/hair-quality.md', 'utf8'), 'hair-quality')
    const professional = parseEditorialDocument(readFileSync('content/editorial/private/professional-access.md', 'utf8'), 'professional-access')
    expect(length?.title).toBe('Find your perfect length.')
    expect(length?.ctaHeading).toBe('')
    expect(length?.ctaBody).toBe('')
    expect(length?.crumb).toBe('Length guide')
    expect(length?.actionHref).toBe('')
    expect(length?.secondaryHref).toBe('')
    expect(length?.blocks.some(block => block.type === 'lengths')).toBe(true)
    expect(length?.blocks.filter(block => block.type === 'heading' && !block.note)).toHaveLength(1)
    expect(length?.blocks.find(block => block.type === 'stone')?.heading).toBe('Choosing your length')
    expect(length?.blocks.find(block => block.type === 'lengths')?.lengths).toHaveLength(3)
    expect(methods?.ctaHeading).toBe('Discover your extension method')
    expect(methods?.blocks.filter(block => block.type === 'method')).toHaveLength(3)
    expect(methods?.blocks.some(block => block.type === 'table' && block.note !== true)).toBe(true)
    expect(methods?.blocks.some(block => block.type === 'figure' && block.frame === 'salon')).toBe(false)
    expect(quality?.blocks.some(block => block.type === 'shades')).toBe(true)
    expect(quality?.kind).toBe('page')
    expect(story?.blocks.some(block => block.type === 'closing')).toBe(true)
    expect(story?.blocks.find(block => block.type === 'products')?.products?.map(product => product.href)).toEqual([
      '/products/genius-weft',
      '/products/nano-extensions',
      '/products/invisi-tapes',
    ])
    expect(parseEditorialDocument(readFileSync('content/editorial/private/delivery-returns.md', 'utf8'), 'delivery-returns')?.hero).toBeNull()
    const contact = parseEditorialDocument(readFileSync('content/editorial/private/contact.md', 'utf8'), 'contact')
    expect(contact?.blocks.length).toBeGreaterThan(0)
    expect(contact?.blocks.every(block => block.note)).toBe(true)
    for (const slug of ['choosing-a-method', 'finding-your-shade']) {
      const draft = parseEditorialDocument(readFileSync(`content/editorial/private/${slug}.md`, 'utf8'), slug)
      expect(draft?.status, slug).toBe('draft')
      expect(draft?.publishedAt, slug).toBe('')
    }
    expect(parseEditorialDocument(article, 'article-technical')?.publishedAt).toBe('')
    const released = parseEditorialDocument(article.replace('status: draft', 'status: published').replace('draft: true', 'draft: false'), 'article-technical', 'published')
    expect(released?.publishedAt).toBe('2026-12-03')
    expect(story?.blocks.some(block => block.note && JSON.stringify(block).includes('17571770'))).toBe(true)
    expect(story?.blocks.some(block => !block.note && JSON.stringify(block).includes('17571770'))).toBe(false)
    expect(professional?.headerActions).toBe(true)
    expect(professional?.blocks.find(block => block.type === 'benefit')?.heading).toBe('Exclusive professional pricing.')
    expect(professional?.actionHref).toBe('/professionals/apply')
    expect(professional?.ctaHeading).toBe('Become an IKONA professional')
    expect(professional?.blocks.some(block => block.type === 'figure')).toBe(false)
    expect(editorialHref('/professionals/apply')).toBe('/professionals/apply')
    expect(editorialHref('/collections/nano-extensions')).toBe('/collections/nano-extensions')
    expect(editorialHref('/collections/invisi-tapes')).toBe('/collections/invisi-tapes')
  })
})
