const ALLOWED_ORIGINS = new Set([
  'https://admin.shopify.com',
  'https://extensions.shopifycdn.com',
])

/** Lets the Shopify Admin extension call the staff API. No other route is changed. */
export default defineEventHandler((event) => {
  const path = (event.path.split('?')[0] || '/').replace(/\/$/, '') || '/'
  if (path !== '/api/admin/professionals' && !path.startsWith('/api/admin/professionals/')) {
    return
  }
  const origin = getHeader(event, 'origin')
  if (!origin || !ALLOWED_ORIGINS.has(origin)) {
    return
  }
  setHeader(event, 'access-control-allow-origin', origin)
  setHeader(event, 'vary', 'Origin')
  setHeader(event, 'access-control-allow-headers', 'Authorization, Content-Type, ngrok-skip-browser-warning')
  setHeader(event, 'access-control-allow-methods', 'GET, OPTIONS')
  if (event.method === 'OPTIONS') {
    setResponseStatus(event, 204)
    return ''
  }
})