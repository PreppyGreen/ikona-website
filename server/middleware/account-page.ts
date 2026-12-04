import { PRIVATE_CACHE_CONTROL } from '../../shared/cache/policy'
import { safeReturnPath } from '../../shared/shopify/oauth'

/** Guests opening an account page start the existing sign-in and return there. */
export default defineEventHandler((event) => {
  if (event.method !== 'GET' && event.method !== 'HEAD') {
    return
  }
  const path = (event.path.split('?')[0] || '/').replace(/\/$/, '') || '/'
  const accountPage = path === '/account'
    || path === '/account/orders'
    || path === '/account/addresses'
    || /^\/account\/orders\/[^/]+$/.test(path)
  const applicationPage = path === '/professionals/apply'
  if (!accountPage && !applicationPage) {
    return
  }
  const safe = safeReturnPath(path, false)
  const destination = applicationPage
    ? '/professionals/apply'
    : safe.startsWith('/account') ? safe : '/account/orders'
  const accept = getHeader(event, 'accept') ?? ''
  if (accept && !accept.includes('text/html') && !accept.includes('*/*')) {
    return
  }
  if (getCookie(event, 'ikona_session') || getCookie(event, 'ikona_refresh')) {
    return
  }
  setHeader(event, 'cache-control', PRIVATE_CACHE_CONTROL)
  setHeader(event, 'x-robots-tag', 'noindex, nofollow, noarchive')
  return sendRedirect(event, `/account/login?return=${encodeURIComponent(destination)}`, 302)
})
