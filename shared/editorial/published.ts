import { parseEditorialDocument, type EditorialDocument } from './document'
import { publishedSources } from './published-sources'

export interface PublishedEditorialRecord {
  kind?: string
  stem?: string
  status?: string
  draft?: boolean
}

function publishedFile(slug: string) {
  return publishedSources[slug] ?? ''
}

export function embeddedPublishedDocuments(): EditorialDocument[] {
  return Object.entries(publishedSources).flatMap(([slug, source]) => {
    const document = parseEditorialDocument(source, slug, 'published')
    return document ? [document] : []
  })
}

const PUBLISHED_FIELDS = [
  'title', 'description', 'draft', 'kind', 'status', 'introduction', 'seoTitle', 'seoDescription',
  'hero', 'heroAlt', 'category', 'slug', 'publishedAt', 'ogFrame', 'relatedArticles', 'relatedGuides',
  'relatedProducts', 'relatedCollections', 'gallery', 'splitFrame', 'splitHeading', 'splitBody',
  'actionLabel', 'actionHref', 'ctaHeading', 'ctaBody', 'secondaryLabel', 'secondaryHref', 'heroPosition', 'discoveryHeading', 'discoveryIntro', 'crumb', 'headerActions', 'contents', 'categories', 'updatedAt',
  'group1', 'group2', 'group3', 'group4', 'group5', 'group6',
  'question1', 'answer1', 'question2', 'answer2', 'question3', 'answer3',
  'question4', 'answer4', 'question5', 'answer5', 'question6', 'answer6',
] as const

export function publishedSource(record: object) {
  const values = record as Record<string, unknown>
  const slug = typeof values.slug === 'string' && values.slug.trim()
    ? values.slug.trim()
    : String(values.stem ?? '').split('/').filter(Boolean).at(-1) ?? ''
  const file = (slug ? publishedFile(slug) : '').replace(/^\uFEFF/, '').trim()
  if (file.startsWith('---')) {
    return file.endsWith('\n') ? file : `${file}\n`
  }
  const lines = ['---']
  for (const key of PUBLISHED_FIELDS) {
    const value = values[key]
    if (typeof value === 'boolean') {
      lines.push(`${key}: ${value}`)
    }
    else if (typeof value === 'string' && value.trim() && !value.includes('\n') && !value.includes('<')) {
      lines.push(`${key}: ${value.trim()}`)
    }
  }
  const body = typeof values.body === 'string' ? values.body : ''
  return `${lines.join('\n')}\n---\n${body}`
}

export function selectPublishedEditorial<T extends PublishedEditorialRecord>(rows: readonly T[], kind: string, slug = ''): T | null {
  return rows.find((row) => {
    if (row.draft !== false || row.kind !== kind || row.status !== 'published') {
      return false
    }
    if (!slug) {
      return true
    }
    return String(row.stem ?? '').endsWith(`/${slug}`)
  }) ?? null
}
