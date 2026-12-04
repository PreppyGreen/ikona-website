import { getRequestHost } from 'h3'
import { editorialAccessOpen, editorialEditors, studioContentAllowed } from '../../shared/editorial/access'
import { EDITORIAL_COOKIE, editorialSessionEmail } from '../utils/editorial-session'

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1'])

function closed(event: Parameters<typeof setResponseStatus>[0]) {
  setResponseHeader(event, 'cache-control', 'private, no-store')
  setResponseHeader(event, 'x-robots-tag', 'noindex, nofollow, noarchive')
  throw createError({ statusCode: 404, statusMessage: 'Not found' })
}

export default defineEventHandler((event) => {
  const path = event.path.split('?')[0] || '/'
  const config = useRuntimeConfig()
  const authoringQuery = Boolean(config.editorialAuthoring) && path.startsWith('/__nuxt_content/editorial')
  const editorial = path.startsWith('/_studio')
    || path.startsWith('/__nuxt_studio')
    || path.startsWith('/preview/editorial')
    || path.startsWith('/editorial')
    || path.startsWith('/api/editorial')
    || authoringQuery
  if (!editorial) {
    return
  }
  setResponseHeader(event, 'cache-control', 'private, no-store')
  setResponseHeader(event, 'x-robots-tag', 'noindex, nofollow, noarchive')
  const developmentMedia = import.meta.dev
    && String(config.public.environment) === 'local'
    && (event.method === 'GET' || event.method === 'HEAD')
    && /^\/api\/editorial\/media\/[a-z0-9-]+$/.test(path)
  if (developmentMedia) {
    return
  }
  const editors = editorialEditors(String(config.editorialEditors ?? ''))
  if (!editorialAccessOpen(String(config.public.environment), editors)) {
    closed(event)
  }
  if (!LOCAL_HOSTS.has(getRequestHost(event, { xForwardedHost: false }).split(':')[0] ?? '')) {
    closed(event)
  }
  if (path.startsWith('/__nuxt_studio/ai') || path.startsWith('/__nuxt_studio/medias')) {
    closed(event)
  }
  if (path.startsWith('/__nuxt_studio/dev/public')) {
    if (event.method !== 'GET' && event.method !== 'HEAD') {
      closed(event)
    }
    return
  }
  if (path.startsWith('/__nuxt_studio/dev/content/')) {
    const target = decodeURIComponent(path.slice('/__nuxt_studio/dev/content/'.length))
    const readable = event.method === 'GET' || event.method === 'HEAD' || event.method === 'PUT' || event.method === 'DELETE'
    if (!studioContentAllowed(target) || !readable) {
      closed(event)
    }
  }
  if (path === '/__nuxt_studio/meta' && (event.method === 'GET' || event.method === 'HEAD')) {
    return
  }
  if (path === '/api/editorial/session' && event.method === 'POST') {
    return
  }
  if (!editorialSessionEmail(event)) {
    deleteCookie(event, EDITORIAL_COOKIE)
    closed(event)
  }
})
