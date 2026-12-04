import { getRequestHost } from 'h3'
import { editorialAccessOpen, editorialEditors } from '../../../shared/editorial/access'
import { accountCookieAttributes } from '../../utils/account-response'
import { EDITORIAL_COOKIE, editorialSessionKey, issueEditorialSession } from '../../utils/editorial-session'

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1'])

export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'private, no-store')
  setHeader(event, 'x-robots-tag', 'noindex, nofollow, noarchive')
  const config = useRuntimeConfig()
  const editors = editorialEditors(String(config.editorialEditors ?? ''))
  const host = getRequestHost(event, { xForwardedHost: false }).split(':')[0] ?? ''
  if (!editorialAccessOpen(String(config.public.environment), editors) || !LOCAL_HOSTS.has(host)) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  const body = await readBody(event).catch(() => null) as { email?: unknown } | null
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (!editors.includes(email)) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  const token = issueEditorialSession(email, editorialSessionKey())
  if (!token) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  const attributes = accountCookieAttributes(String(config.public.siteUrl))
  setCookie(event, EDITORIAL_COOKIE, token, { ...attributes, maxAge: 60 * 60 * 8 })
  return { status: 'signed-in' }
})
