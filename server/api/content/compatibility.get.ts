import { queryCollection } from '@nuxt/content/server'

const DRAFT_SENTENCE = 'This draft sentence is private to the repository.'

export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'private, no-store')
  setHeader(event, 'x-robots-tag', 'noindex, nofollow')
  const published = await queryCollection(event, 'editorial').where('draft', '=', false).all()
  const titles = published.map(item => item.title).filter((title): title is string => typeof title === 'string')
  const body = JSON.stringify({ status: 'ok', titles })
  if (body.includes(DRAFT_SENTENCE) || titles.some(title => title.toLowerCase().includes('draft'))) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  return { status: 'ok', titles }
})
