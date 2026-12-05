<script setup lang="ts">
import { parseEditorialDocument, publicEditorialPath, type EditorialDocument } from '#shared/editorial/document'
import { canonicalEditorialPath, developmentCustomer } from '#shared/editorial/development'
import { embeddedPublishedDocuments, publishedSource, selectPublishedEditorial } from '#shared/editorial/published'

const props = withDefaults(defineProps<{
  kind: string
  slug?: string
}>(), {
  slug: '',
})

const developmentOpen = useDevelopmentEditorial()

interface DevelopmentCard {
  slug: string
  title: string
  description: string
  category: string
  hero: EditorialDocument['hero']
  href: string
}

const slugPending = () => ['article', 'category', 'guide'].includes(props.kind) && !props.slug

function documentHref(document: EditorialDocument) {
  return canonicalEditorialPath(document.kind, document.slug) ?? publicEditorialPath(document.kind, document.slug)
}

function categoryLinksFor(current: EditorialDocument, documents: readonly EditorialDocument[]) {
  return current.categories.flatMap((related) => {
    const relatedDocument = documents.find(document => document.slug === related)
    if (!relatedDocument) {
      return []
    }
    return [{ title: relatedDocument.title, href: documentHref(relatedDocument) }]
  })
}

function cardsFor(current: EditorialDocument, documents: readonly EditorialDocument[]): DevelopmentCard[] {
  return current.relatedArticles.flatMap((related) => {
    const relatedDocument = documents.find(document => document.slug === related)
    if (!relatedDocument) {
      return []
    }
    return [{
      slug: relatedDocument.slug,
      title: relatedDocument.title,
      description: relatedDocument.description,
      category: relatedDocument.category,
      hero: relatedDocument.hero,
      href: documentHref(relatedDocument),
    }]
  })
}

function documentsFromRows(rows: readonly object[]) {
  return rows.flatMap((row) => {
    const record = row as { stem?: string }
    const slug = String(record.stem ?? '').split('/').filter(Boolean).at(-1) ?? ''
    const document = slug ? parseEditorialDocument(publishedSource(row), slug, 'published') : null
    return document ? [document] : []
  })
}

function viewFor(kind: string, slug: string, documents: readonly EditorialDocument[]) {
  const published = documents.find(document => document.kind === kind && (!slug || document.slug === slug))
  if (!published) {
    return null
  }
  return {
    document: published,
    cards: cardsFor(published, documents),
    categoryLinks: categoryLinksFor(published, documents),
    development: false,
    pending: false,
  }
}

const { data } = await useAsyncData(
  () => `published-editorial-${props.kind}-${props.slug}`,
  async () => {
    if (slugPending()) {
      return { document: null, cards: [] as DevelopmentCard[], categoryLinks: [] as { title: string, href: string }[], development: false, pending: true }
    }
    let documents: EditorialDocument[] = []
    try {
      const rows = await queryCollection('editorial').where('draft', '=', false).all()
      const record = selectPublishedEditorial(rows, props.kind, props.slug)
      documents = record ? documentsFromRows(rows) : []
    }
    catch {
      documents = []
    }
    const published = viewFor(props.kind, props.slug, documents) ?? viewFor(props.kind, props.slug, embeddedPublishedDocuments())
    if (published) {
      return published
    }
    if (!developmentOpen || !developmentCustomer(props.kind, props.slug)) {
      return null
    }
    try {
      const response = await $fetch<{ document: EditorialDocument, cards: DevelopmentCard[] }>('/api/dev/editorial-presentation', {
        query: { kind: props.kind, slug: props.slug },
      })
      return { document: response.document, cards: response.cards ?? [], categoryLinks: [], development: true, pending: false }
    }
    catch {
      return null
    }
  },
  { watch: [() => props.kind, () => props.slug] },
)

const view = computed(() => data.value)
const document = computed(() => view.value?.document ?? null)

if (!slugPending() && !document.value) {
  throw createError({ statusCode: 404, statusMessage: 'Not found' })
}

if (import.meta.server && view.value?.development) {
  const event = useRequestEvent()
  if (event) {
    (event.context as { ikonaPreview?: boolean }).ikonaPreview = true
  }
}

const categoryLinks = computed(() => view.value?.categoryLinks ?? [])
const cards = computed(() => view.value?.cards ?? [])
</script>

<template>
  <EditorialDocument v-if="document" :document="document" :cards="cards" :category-links="categoryLinks" :fixture="false" :review="false" />
</template>
