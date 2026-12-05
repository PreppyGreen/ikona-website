import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { catalogueName, editorialBlocks, editorialHref, parseEditorialDocument } from '../../shared/editorial/document'
import { embeddedPublishedDocuments, publishedSource } from '../../shared/editorial/published'

const article = readFileSync('content/editorial/published/article-technical.md', 'utf8')

describe('editorial documents', () => {
  it('reads a private fixture and drops unsafe links and markup', () => {
    const document = parseEditorialDocument(article, 'article-technical', 'published')
    expect(document?.kind).toBe('article')
    expect(document?.status).toBe('published')
    expect(document?.seoTitle).toBe('Article fixture')
    expect(document?.relatedProducts).toEqual(['genius-weft'])
    expect(editorialHref('javascript:alert(1)')).toBeNull()
    expect(editorialHref('/shop')).toBe('/shop')
    const blocks = editorialBlocks('## Heading\n\n<script>alert(1)</script>\n\nSee the [shop](/shop) and [script](javascript:alert(1)).')
    expect(blocks.some(block => JSON.stringify(block).includes('<script>'))).toBe(false)
    expect(JSON.stringify(blocks)).toContain('/shop')
    expect(JSON.stringify(blocks)).not.toContain('javascript:')
    expect(parseEditorialDocument(article, 'article-technical')).toBeNull()
    const guide = parseEditorialDocument(readFileSync('content/editorial/published/guide-methods.md', 'utf8'), 'guide-methods', 'published')
    expect(guide?.blocks.some(block => block.type === 'table')).toBe(true)
    expect(guide?.blocks.some(block => block.type === 'steps')).toBe(true)
    expect(guide?.blocks.some(block => block.type === 'figure')).toBe(true)
    expect(catalogueName('genius-weft')).toBe('Genius Weft')
    expect(catalogueName('genius-wefts')).toBe('Genius Wefts')
    expect(catalogueName('hair-extensions')).toBe('All hair extensions')
    const care = parseEditorialDocument(readFileSync('content/editorial/published/faq-care.md', 'utf8'), 'faq-care', 'published')
    expect(care?.hero).toBeNull()
    expect(care?.groups).toHaveLength(2)
  })

  it('publishes the accepted customer pages and keeps technical fixtures private', () => {
    const slugs = ['our-story', 'hair-quality', 'methods', 'length', 'colour', 'hair-care', 'delivery-returns', 'contact', 'customer-care']
    for (const slug of slugs) {
      const source = readFileSync(`content/editorial/published/${slug}.md`, 'utf8')
      const document = parseEditorialDocument(source, slug, 'published')
      expect(document?.status, slug).toBe('published')
      expect(document?.title, slug).toBeTruthy()
      expect(source.startsWith('---\n'), slug).toBe(true)
      expect(source).toContain('draft: false')
      expect(source).not.toContain(':::note')
    }
    expect(parseEditorialDocument(article, 'article-technical', 'published')?.status).toBe('published')
    for (const name of readdirSync('content/editorial/published').filter(item => item.endsWith('.md'))) {
      const slug = name.slice(0, -3)
      const released = parseEditorialDocument(readFileSync(`content/editorial/published/${name}`, 'utf8'), slug, 'published')
      expect(released?.status, slug).toBe('published')
    }
    const care = parseEditorialDocument(readFileSync('content/editorial/published/hair-care.md', 'utf8'), 'hair-care', 'published')
    expect(care?.blocks.some(block => JSON.stringify(block).toLowerCase().includes('not approved'))).toBe(true)
    const questions = parseEditorialDocument(readFileSync('content/editorial/published/customer-care.md', 'utf8'), 'customer-care', 'published')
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
    const drafted = article
      .replace('status: published', 'status: draft')
      .replace('draft: false', 'draft: true')
    expect(parseEditorialDocument(article, 'article-technical', 'published')?.status).toBe('published')
    expect(parseEditorialDocument(drafted, 'article-technical', 'published')).toBeNull()
    const rebuilt = publishedSource({
      title: 'Article fixture',
      description: 'Technical description',
      introduction: 'Technical introduction',
      draft: false,
      kind: 'article',
      status: 'published',
      hero: 'shade',
      slug: 'synthetic-article',
      updatedAt: '2026-12-03',
      body: 'Visible paragraph.\n\n<script>alert(1)</script>',
      seoTitle: '<script>',
    })
    const parsed = parseEditorialDocument(rebuilt, 'synthetic-article', 'published')
    expect(parsed?.blocks.some(block => block.type === 'paragraph')).toBe(true)
    expect(JSON.stringify(parsed?.blocks)).not.toContain('<script>')
    expect(rebuilt).not.toContain('seoTitle')
  })

  it('separates editorial notes, length marks, and the approved calls to action', () => {
    const noted = editorialBlocks('Visible.\n\n:::note\n\n## Withheld\n\nNot approved.\n\n:::\n\n:::lengths')
    expect(noted.find(block => block.type === 'paragraph')?.note).toBeUndefined()
    expect(noted.find(block => block.type === 'heading')?.note).toBe(true)
    expect(noted.some(block => block.type === 'lengths')).toBe(true)
    const length = parseEditorialDocument(readFileSync('content/editorial/published/length.md', 'utf8'), 'length', 'published')
    expect(publishedSource({ slug: 'methods' })).toContain(':::method weft')
    expect(parseEditorialDocument(publishedSource({ slug: 'journal' }), 'journal', 'published')?.title).toBe('The IKONA Journal')
    expect(parseEditorialDocument(publishedSource({ slug: 'customer-care' }), 'customer-care', 'published')?.kind).toBe('faq')
    expect(embeddedPublishedDocuments().find(document => document.slug === 'hair-care')?.title).toBe('Hair care guide')
    const methods = parseEditorialDocument(readFileSync('content/editorial/published/methods.md', 'utf8'), 'methods', 'published')
    const story = parseEditorialDocument(readFileSync('content/editorial/published/our-story.md', 'utf8'), 'our-story', 'published')
    const quality = parseEditorialDocument(readFileSync('content/editorial/published/hair-quality.md', 'utf8'), 'hair-quality', 'published')
    const professional = readFileSync('app/pages/professionals/index.vue', 'utf8')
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
    expect(parseEditorialDocument(readFileSync('content/editorial/published/delivery-returns.md', 'utf8'), 'delivery-returns', 'published')?.hero).toBeNull()
    const contact = parseEditorialDocument(readFileSync('content/editorial/published/contact.md', 'utf8'), 'contact', 'published')
    expect(contact?.blocks.some(block => block.note)).toBe(false)
    for (const slug of ['choosing-a-method', 'finding-your-shade']) {
      const releasedArticle = parseEditorialDocument(readFileSync(`content/editorial/published/${slug}.md`, 'utf8'), slug, 'published')
      expect(releasedArticle?.status, slug).toBe('published')
      expect(releasedArticle?.publishedAt, slug).toBe('2026-12-04')
    }
    const drafted = article.replace('status: published', 'status: draft').replace('draft: false', 'draft: true')
    expect(parseEditorialDocument(drafted, 'article-technical')?.publishedAt).toBe('')
    expect(parseEditorialDocument(article, 'article-technical', 'published')?.publishedAt).toBe('2026-12-03')
    expect(story?.blocks.some(block => block.note)).toBe(false)
    expect(JSON.stringify(story?.blocks)).not.toContain('17571770')
    expect(professional).toContain('href="/professionals/apply"')
    expect(professional).toContain('professionalsPage')
    expect(editorialHref('/professionals/apply')).toBe('/professionals/apply')
    expect(editorialHref('/collections/nano-extensions')).toBe('/collections/nano-extensions')
    expect(editorialHref('/collections/invisi-tapes')).toBe('/collections/invisi-tapes')
  })
})
