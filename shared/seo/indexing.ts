export const ROBOTS_DENIED = 'noindex, nofollow, noarchive'

const UAT_HOST = 'uat.ikonahair.com'

function hostname(value: string | undefined): string {
  if (!value) {
    return ''
  }
  const candidate = value.includes('://') ? value : `https://${value}`
  try {
    return new URL(candidate).hostname.toLowerCase()
  }
  catch {
    return ''
  }
}

function isUatHost(value: string | undefined): boolean {
  const host = hostname(value)
  return host === UAT_HOST || host.endsWith(`.${UAT_HOST}`)
}

function isLocalHost(value: string | undefined): boolean {
  const host = hostname(value)
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]'
}

export interface IndexingInput {
  environment?: string
  host?: string
  forwardedHost?: string
  siteUrl?: string
  /** Explicit live-only switch. Absent, empty, and every other value stay non-indexable. */
  indexLive?: string
}

/**
 * Indexing stays off unless the deployment is live, the public site URL is a non-UAT host,
 * and the live switch is exactly `true`. A UAT hostname denies indexing even if those are set.
 */
export function indexingAllowed(input: IndexingInput): boolean {
  if (isUatHost(input.host) || isUatHost(input.forwardedHost) || isUatHost(input.siteUrl)) {
    return false
  }
  if (input.environment !== 'live' || input.indexLive !== 'true') {
    return false
  }
  const siteHost = hostname(input.siteUrl)
  if (!siteHost || isLocalHost(siteHost)) {
    return false
  }
  return true
}

/** Origin for canonical and social URLs. The UAT hostname is never returned. */
export function canonicalOrigin(siteUrl: string | undefined): string | null {
  if (!siteUrl || isUatHost(siteUrl)) {
    return null
  }
  try {
    return new URL(siteUrl).origin
  }
  catch {
    return null
  }
}

export function canonicalHref(siteUrl: string | undefined, path: string): string | null {
  const origin = canonicalOrigin(siteUrl)
  if (!origin) {
    return null
  }
  const normalised = path.startsWith('/') ? path : `/${path}`
  return `${origin}${normalised}`
}
