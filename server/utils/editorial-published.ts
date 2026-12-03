import { queryCollection } from '@nuxt/content/server'
import type { H3Event } from 'h3'
import { selectPublishedEditorial } from '../../shared/editorial/published'

export async function findPublishedEditorial(event: H3Event, kind: string, slug = '') {
  const rows = await queryCollection(event, 'editorial').where('draft', '=', false).all()
  return selectPublishedEditorial(rows, kind, slug)
}
