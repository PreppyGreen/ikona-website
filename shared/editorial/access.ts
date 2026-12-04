export const EDITORIAL_STATUSES = ['draft', 'in-review', 'approved', 'published'] as const
export type EditorialStatus = typeof EDITORIAL_STATUSES[number]

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const PRIVATE_PREFIX = 'content/editorial/private/'
const PUBLISHED_PREFIX = 'content/editorial/published/'

export function editorialEditors(value: string | undefined): string[] {
  if (!value) {
    return []
  }
  return value.split(',').map(item => item.trim().toLowerCase()).filter(item => item.includes('@') && !item.includes(' '))
}

export function editorialAccessOpen(environment: string | undefined, editors: readonly string[]): boolean {
  return environment === 'local' && editors.length > 0
}

/** The Studio client is loaded only for local authoring. An empty editor list keeps it out of CI. */
export function studioModuleEnabled(production: boolean, environment: string | undefined, editors: string | undefined) {
  return !production && editorialAccessOpen(environment ?? 'local', editorialEditors(editors))
}

export function editorialSlug(value: string): string | null {
  const slug = value.trim().toLowerCase()
  return SLUG.test(slug) ? slug : null
}

export function privateEditorialPath(slug: string): string | null {
  const safe = editorialSlug(slug)
  return safe ? `${PRIVATE_PREFIX}${safe}.md` : null
}

export function publishedEditorialPath(slug: string): string | null {
  const safe = editorialSlug(slug)
  return safe ? `${PUBLISHED_PREFIX}${safe}.md` : null
}

export function studioContentAllowed(path: string): boolean {
  const normalised = path.replaceAll('\\', '/').replace(/^\/+/, '')
  if (normalised.includes('..') || normalised.includes('\0')) {
    return false
  }
  return normalised.startsWith('editorial/private/') && !normalised.endsWith('/')
}

export function editorialStatus(value: string | undefined): EditorialStatus | null {
  return EDITORIAL_STATUSES.find(status => status === value) ?? null
}

export function publicationTarget(status: EditorialStatus | null, slug: string): string | null {
  if (status !== 'approved') {
    return null
  }
  return publishedEditorialPath(slug)
}
