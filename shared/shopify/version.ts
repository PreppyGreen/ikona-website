/** Latest stable Shopify API version, confirmed from Shopify's versioning table on 28 November 2026. */
export const SHOPIFY_API_VERSION = '2026-10'

export const SHOPIFY_API_VERSION_RECORD = {
  version: SHOPIFY_API_VERSION,
  status: 'latest-stable',
  released: '2026-10-01',
  accessibleUntil: '2027-10-16T15:00:00Z',
  source: 'https://shopify.dev/docs/api/usage/versioning',
} as const

export const SHOPIFY_REQUEST_TIMEOUT_MS = 8_000

/** API Gateway HTTP APIs reject a request whose combined request line and headers exceed 10 KB. */
export const HTTP_API_COMBINED_LIMIT_BYTES = 10_240

/** Leave room for the request line and ordinary headers before cookies are attached. */
export const SESSION_COOKIE_BUDGET_BYTES = HTTP_API_COMBINED_LIMIT_BYTES - 2_048

/** Practical per-cookie limit enforced by common browsers. */
export const BROWSER_COOKIE_LIMIT_BYTES = 4_096
