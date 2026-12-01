/** The account dashboard is Phase 4B. A document request for `/account` starts sign-in instead of publishing an empty page. */
export default defineEventHandler((event) => {
  if (event.method !== 'GET' && event.method !== 'HEAD') {
    return
  }
  const path = (event.path.split('?')[0] || '/').replace(/\/$/, '') || '/'
  if (path !== '/account') {
    return
  }
  const accept = getHeader(event, 'accept') ?? ''
  if (accept && !accept.includes('text/html') && !accept.includes('*/*')) {
    return
  }
  return sendRedirect(event, '/account/login?return=%2F', 302)
})