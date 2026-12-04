import type { EditorialKind } from './document'

export interface DevelopmentEditorialRoute {
  path: string
  slug: string
  kind: EditorialKind
  /** The route used by navigation. Aliases serve the same page. */
  canonical: boolean
}

/**
 * Canonical public paths for accepted customer editorial.
 * Alias paths redirect here. Technical fixtures are absent.
 * Professional Access is the Vue page at /professionals.
 * The interactive shade-match tool stays on the local development server.
 */
export const DEVELOPMENT_EDITORIAL_ROUTES: readonly DevelopmentEditorialRoute[] = [
  { path: '/about', slug: 'our-story', kind: 'page', canonical: true },
  { path: '/stories/our-story', slug: 'our-story', kind: 'page', canonical: false },
  { path: '/hair-quality', slug: 'hair-quality', kind: 'page', canonical: true },
  { path: '/stories/hair-quality', slug: 'hair-quality', kind: 'page', canonical: false },
  { path: '/guides/methods', slug: 'methods', kind: 'guide', canonical: true },
  { path: '/length-guide', slug: 'length', kind: 'guide', canonical: true },
  { path: '/guides/length', slug: 'length', kind: 'guide', canonical: false },
  { path: '/colour-guide', slug: 'colour', kind: 'guide', canonical: true },
  { path: '/guides/colour', slug: 'colour', kind: 'guide', canonical: false },
  { path: '/haircare-guide', slug: 'hair-care', kind: 'guide', canonical: true },
  { path: '/guides/hair-care', slug: 'hair-care', kind: 'guide', canonical: false },
  { path: '/faq', slug: 'customer-care', kind: 'faq', canonical: true },
  { path: '/delivery-returns', slug: 'delivery-returns', kind: 'page', canonical: true },
  { path: '/stories/delivery-returns', slug: 'delivery-returns', kind: 'page', canonical: false },
  { path: '/contact', slug: 'contact', kind: 'page', canonical: true },
  { path: '/stories/contact', slug: 'contact', kind: 'page', canonical: false },
  { path: '/privacy-policy', slug: 'privacy-policy', kind: 'page', canonical: true },
  { path: '/terms', slug: 'terms', kind: 'page', canonical: true },
  { path: '/cookie-policy', slug: 'cookie-policy', kind: 'page', canonical: true },
  { path: '/journal', slug: 'journal', kind: 'landing', canonical: true },
  { path: '/journal/choosing-a-method', slug: 'choosing-a-method', kind: 'article', canonical: true },
  { path: '/journal/finding-your-shade', slug: 'finding-your-shade', kind: 'article', canonical: true },
]

export function developmentEditorialEnabled(dev: boolean, environment: string | undefined) {
  return dev === true && environment === 'local'
}

export function developmentCustomer(kind: string, slug: string): DevelopmentEditorialRoute | null {
  if (slug === '' && (kind === 'faq' || kind === 'landing')) {
    return DEVELOPMENT_EDITORIAL_ROUTES.find(route => route.canonical && route.kind === kind) ?? null
  }
  return DEVELOPMENT_EDITORIAL_ROUTES.find(route => route.canonical && route.kind === kind && route.slug === slug) ?? null
}

export function developmentCustomerPath(slug: string): string | null {
  return DEVELOPMENT_EDITORIAL_ROUTES.find(route => route.canonical && route.slug === slug)?.path ?? null
}

export function canonicalEditorialPath(kind: string, slug: string): string | null {
  if (slug === '' && (kind === 'faq' || kind === 'landing')) {
    return DEVELOPMENT_EDITORIAL_ROUTES.find(route => route.canonical && route.kind === kind)?.path ?? null
  }
  return DEVELOPMENT_EDITORIAL_ROUTES.find(route => route.canonical && route.kind === kind && route.slug === slug)?.path
    ?? developmentCustomerPath(slug)
}

export function developmentPlannedPaths(): Set<string> {
  return new Set(DEVELOPMENT_EDITORIAL_ROUTES.filter(route => route.canonical).map(route => route.path))
}
