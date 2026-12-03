import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { privateEditorialPath } from '../../shared/editorial/access'
import { DEVELOPMENT_EDITORIAL_ROUTES, developmentCustomer, developmentCustomerPath } from '../../shared/editorial/development'
import { parseEditorialDocument, type EditorialDocument } from '../../shared/editorial/document'

export interface DevelopmentEditorialCard {
  slug: string
  title: string
  description: string
  category: string
  hero: NonNullable<EditorialDocument['hero']>
  href: string
}

export async function readDevelopmentEditorial(kind: string, slug: string): Promise<EditorialDocument | null> {
  const route = developmentCustomer(kind, slug)
  if (!route) {
    return null
  }
  const relative = privateEditorialPath(route.slug)
  if (!relative) {
    return null
  }
  const source = await readFile(resolve(relative), 'utf8').catch(() => '')
  const document = parseEditorialDocument(source, route.slug)
  if (!document || document.kind !== route.kind) {
    return null
  }
  return {
    ...document,
    blocks: document.blocks.filter(block => block.note !== true),
  }
}

export async function readDevelopmentCards(slugs: readonly string[]): Promise<DevelopmentEditorialCard[]> {
  const cards: DevelopmentEditorialCard[] = []
  for (const slug of slugs) {
    const route = DEVELOPMENT_EDITORIAL_ROUTES.find(item => item.canonical && item.slug === slug)
    const href = developmentCustomerPath(slug)
    if (!route || !href) {
      continue
    }
    const related = await readDevelopmentEditorial(route.kind, route.slug)
    if (!related?.hero) {
      continue
    }
    cards.push({
      slug: related.slug,
      title: related.title,
      description: related.description,
      category: related.category,
      hero: related.hero,
      href,
    })
  }
  return cards
}
