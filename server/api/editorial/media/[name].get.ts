import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { editorialSessionEmail } from '../../../utils/editorial-session'

const FILES = new Set([
  'genius-weft-primary',
  'genius-weft-application',
  'genius-weft-texture',
  'nano-extensions-primary',
  'nano-extensions-application',
  'nano-extensions-texture',
  'invisi-tapes-primary',
  'invisi-tapes-application',
  'invisi-tapes-texture',
])

export default defineEventHandler(async (event) => {
  const developmentMedia = import.meta.dev && String(useRuntimeConfig().public.environment) === 'local'
  if (!developmentMedia && !editorialSessionEmail(event)) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  const name = getRouterParam(event, 'name')?.replace(/\.jpg$/, '')
  if (!name || !FILES.has(name)) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  const directory = resolve(process.cwd(), 'config/catalogue/imagery')
  const webp = resolve(directory, `${name}.webp`)
  const acceptsWebp = (getHeader(event, 'accept') ?? '').includes('image/webp') && existsSync(webp)
  setHeader(event, 'content-type', acceptsWebp ? 'image/webp' : 'image/jpeg')
  setHeader(event, 'vary', 'Accept')
  setHeader(event, 'cache-control', 'private, no-store')
  return readFile(acceptsWebp ? webp : resolve(directory, `${name}.jpg`))
})
