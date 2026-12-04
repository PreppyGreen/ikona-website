import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { privateEditorialPath } from '../../../../shared/editorial/access'
import { parseEditorialDocument } from '../../../../shared/editorial/document'
import { parseEditorialPreview } from '../../../../shared/editorial/preview'

async function readPrivate(slug: string) {
  const relative = privateEditorialPath(slug)
  if (!relative) {
    return ''
  }
  return readFile(resolve(relative), 'utf8').catch(() => '')
}

export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'private, no-store')
  setHeader(event, 'x-robots-tag', 'noindex, nofollow, noarchive')
  const slug = String(event.context.params?.slug ?? '')
  const source = await readPrivate(slug)
  const document = parseEditorialDocument(source, slug)
  if (document) {
    const cards = []
    for (const related of document.relatedArticles) {
      const relatedDocument = parseEditorialDocument(await readPrivate(related), related)
      if (!relatedDocument) {
        continue
      }
      cards.push({
        slug: relatedDocument.slug,
        title: relatedDocument.title,
        description: relatedDocument.description,
        category: relatedDocument.category,
        hero: relatedDocument.hero,
        href: `/preview/editorial/${relatedDocument.slug}`,
      })
    }
    const categoryLinks = []
    for (const category of document.categories) {
      const categoryDocument = parseEditorialDocument(await readPrivate(category), category)
      if (!categoryDocument) {
        continue
      }
      categoryLinks.push({
        title: categoryDocument.title,
        href: `/preview/editorial/${categoryDocument.slug}`,
      })
    }
    return { document, cards, categoryLinks }
  }
  const preview = parseEditorialPreview(source)
  if (!preview) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  return { preview }
})
