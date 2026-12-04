import { queryCollection } from '@nuxt/content/server'

const DRAFT_SENTENCE = 'This draft sentence is private to the repository.'
const FIXTURE_SENTENCE = 'This compatibility record is a technical fixture.'

const CLOSED_CONTENT_PROBE = new Set(['production', 'live', 'uat'])

export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'private, no-store')
  setHeader(event, 'x-robots-tag', 'noindex, nofollow, noarchive')
  const environment = String(useRuntimeConfig(event).public.environment)
  if (CLOSED_CONTENT_PROBE.has(environment)) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }

  const published = await queryCollection(event, 'editorial').where('draft', '=', false).all()
  const titles = published.map(item => item.title).filter((title): title is string => typeof title === 'string')
  const body = JSON.stringify({ status: 'ok', titles })
  const unpublished = body.includes(DRAFT_SENTENCE)
    || body.includes(FIXTURE_SENTENCE)
    || titles.some(title => title.toLowerCase().includes('draft') || title.toLowerCase().includes('compatibility'))
  if (unpublished) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  return { status: 'ok', titles }
})
