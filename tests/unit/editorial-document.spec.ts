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
})
