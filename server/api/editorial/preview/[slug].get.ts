import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { privateEditorialPath } from '../../../../shared/editorial/access'
import { parseEditorialPreview } from '../../../../shared/editorial/preview'

export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'private, no-store')
  setHeader(event, 'x-robots-tag', 'noindex, nofollow')
  const slug = event.context.params?.slug ?? ''
  const relative = privateEditorialPath(slug)
  if (!relative) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  const source = await readFile(resolve(relative), 'utf8').catch(() => '')
  const preview = parseEditorialPreview(source)
  if (!preview) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  return preview
})
