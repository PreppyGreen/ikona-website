export const BASKET_COOKIE_NAME = 'ikona_basket'

export const SESSION_COOKIE_NAMES = [
  'ikona_session',
  'ikona_customer',
  'ikona_preview',
  'ikona_oauth_state',
  'ikona_pkce',
  'ikona_id_token',
  'ikona_refresh',
  'ikona_editorial',
  BASKET_COOKIE_NAME,
] as const

/** Exact paths and their wildcard children are private. `/api` does not match `/api/` unless both are listed via the prefix rule. */
export const PRIVATE_ROUTES = ['/api', '/account', '/basket', '/search', '/preview', '/professionals/apply', '/professionals/review', '/admin/professionals', '/__nuxt_content', '/_studio', '/__nuxt_studio'] as const

export const PUBLIC_ROUTES = [
  '/',
  '/shop',
  '/collections',
  '/products',
  '/journal',
  '/professionals',
  '/shade-match',
  '/colour-guide',
  '/length-guide',
  '/about',
  '/hair-quality',
  '/contact',
  '/faq',
  '/delivery-returns',
  '/haircare-guide',
  '/guides',
  '/privacy-policy',
  '/cookie-policy',
  '/terms',
] as const

export const OAUTH_CALLBACK_PATH = '/account/callback'
export const OAUTH_CALLBACK_QUERY_KEYS = ['code', 'state', 'error', 'iss'] as const
export const PUBLIC_QUERY_KEYS = ['shade', 'length', 'method', 'sort', 'page'] as const

export const PUBLIC_HTML_METHODS = ['GET', 'HEAD', 'OPTIONS'] as const
export const API_METHODS = ['GET', 'HEAD', 'OPTIONS', 'POST', 'PUT', 'PATCH', 'DELETE'] as const
export const OAUTH_CALLBACK_METHODS = ['GET', 'HEAD'] as const

export const PUBLIC_CACHE_CONTROL = 'public, max-age=0, s-maxage=60, stale-while-revalidate=300'
export const PRIVATE_CACHE_CONTROL = 'private, no-store'
export const IMMUTABLE_CACHE_CONTROL = 'public, max-age=31536000, immutable'

export interface CacheInput {
  path: string
  cookieHeader?: string | null
  preview?: boolean
  tradePricing?: boolean
  setCookie?: boolean
  contentSecurityPolicy?: string | null
}

export interface CacheDecision {
  scope: 'public' | 'private'
  cacheControl: string
  reason: string
}

export function normalisePath(input: string): string {
  const path = input.split('?')[0] || '/'
  if (path.length > 1 && path.endsWith('/')) {
    return path.slice(0, -1)
  }
  return path || '/'
}

export function matchesRoute(path: string, route: string): boolean {
  return path === route || path.startsWith(`${route}/`)
}

export function isPrivatePath(path: string): boolean {
  const normalised = normalisePath(path)
  return PRIVATE_ROUTES.some(route => matchesRoute(normalised, route))
}

export function isKnownPublicPath(path: string): boolean {
  const normalised = normalisePath(path)
  if (normalised === '/') {
    return true
  }
  return PUBLIC_ROUTES.some(route => route !== '/' && matchesRoute(normalised, route))
}

export function hasSessionCookie(cookieHeader: string | null | undefined): boolean {
  if (!cookieHeader) {
    return false
  }
  return cookieHeader.split(';').some((part) => {
    const name = part.split('=')[0]?.trim() ?? ''
    return (SESSION_COOKIE_NAMES as readonly string[]).includes(name)
  })
}

export function contentSecurityPolicyHasNonce(policy: string | null | undefined): boolean {
  if (!policy) {
    return false
  }
  return /(?:^|[\s;])'nonce-[^']+'/.test(policy) || /(?:^|\s)nonce-[A-Za-z0-9+/=_-]+/.test(policy)
}

export function classifyCache(input: CacheInput): CacheDecision {
  const path = normalisePath(input.path)

  if (path.startsWith('/_nuxt/') && !contentSecurityPolicyHasNonce(input.contentSecurityPolicy)) {
    return { scope: 'public', cacheControl: IMMUTABLE_CACHE_CONTROL, reason: 'hashed-asset' }
  }

  if (contentSecurityPolicyHasNonce(input.contentSecurityPolicy)) {
    return { scope: 'private', cacheControl: PRIVATE_CACHE_CONTROL, reason: 'csp-nonce' }
  }

  if (input.setCookie) {
    return { scope: 'private', cacheControl: PRIVATE_CACHE_CONTROL, reason: 'set-cookie' }
  }

  if (input.preview) {
    return { scope: 'private', cacheControl: PRIVATE_CACHE_CONTROL, reason: 'preview' }
  }

  if (input.tradePricing) {
    return { scope: 'private', cacheControl: PRIVATE_CACHE_CONTROL, reason: 'trade-pricing' }
  }

  if (hasSessionCookie(input.cookieHeader)) {
    return { scope: 'private', cacheControl: PRIVATE_CACHE_CONTROL, reason: 'session-cookie' }
  }

  if (isPrivatePath(path)) {
    return { scope: 'private', cacheControl: PRIVATE_CACHE_CONTROL, reason: 'private-route' }
  }

  if (isKnownPublicPath(path)) {
    return { scope: 'public', cacheControl: PUBLIC_CACHE_CONTROL, reason: 'public-route' }
  }

  return { scope: 'private', cacheControl: PRIVATE_CACHE_CONTROL, reason: 'fail-closed' }
}
