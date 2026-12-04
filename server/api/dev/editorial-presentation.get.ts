import { developmentEditorialEnabled } from '../../../shared/editorial/development'
import { readDevelopmentCards, readDevelopmentEditorial } from '../../utils/editorial-development'

export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'private, no-store')
  setHeader(event, 'x-robots-tag', 'noindex, nofollow, noarchive')
  if (!import.meta.dev || !developmentEditorialEnabled(true, String(useRuntimeConfig().public.environment))) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  const query = getQuery(event)
  const document = await readDevelopmentEditorial(String(query.kind ?? ''), String(query.slug ?? ''))
  if (!document) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  const context = event.context as { ikonaPreview?: boolean }
  context.ikonaPreview = true
  const cards = await readDevelopmentCards(document.relatedArticles)
  return { document, cards }
})
