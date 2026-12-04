<script setup lang="ts">
import { parseEditorialDocument, publicEditorialPath, type EditorialDocument } from '#shared/editorial/document'
import { canonicalEditorialPath, developmentCustomer } from '#shared/editorial/development'
import { publishedSource, selectPublishedEditorial } from '#shared/editorial/published'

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

function publishedMatch(rows: readonly object[], related: string) {
  const match = rows.find((row) => {
    const record = row as { stem?: string, draft?: boolean, status?: string }
    return String(record.stem ?? '').endsWith(`/${related}`) && record.draft === false && record.status === 'published'
  })
  return match ? parseEditorialDocument(publishedSource(match), related, 'published') : null
}

function categoryLinksFor(current: EditorialDocument, rows: readonly object[]) {
  return current.categories.flatMap((related) => {
    const relatedDocument = publishedMatch(rows, related)
    if (!relatedDocument) {
      return []
    }
    return [{ title: relatedDocument.title, href: canonicalEditorialPath(relatedDocument.kind, relatedDocument.slug) ?? publicEditorialPath(relatedDocument.kind, relatedDocument.slug) }]
  })
}

function cardsFor(current: EditorialDocument, rows: readonly object[]): DevelopmentCard[] {
  return current.relatedArticles.flatMap((related) => {
    const relatedDocument = publishedMatch(rows, related)
    if (!relatedDocument) {
      return []
    }
    return [{
      slug: relatedDocument.slug,
      title: relatedDocument.title,
      description: relatedDocument.description,
      category: relatedDocument.category,
      hero: relatedDocument.hero,
      href: canonicalEditorialPath(relatedDocument.kind, relatedDocument.slug) ?? publicEditorialPath(relatedDocument.kind, relatedDocument.slug),
    }]
  })
}

const { data } = await useAsyncData(
  () => `published-editorial-${props.kind}-${props.slug}`,
  async () => {
    if (slugPending()) {
      return { document: null, cards: [] as DevelopmentCard[], categoryLinks: [] as { title: string, href: string }[], development: false, pending: true }
    }
    const rows = await queryCollection('editorial').where('draft', '=', false).all()
    const record = selectPublishedEditorial(rows, props.kind, props.slug)
    const publishedSlug = props.slug || String(record?.stem ?? '').split('/').at(-1) || ''
    const published = record ? parseEditorialDocument(publishedSource(record), publishedSlug, 'published') : null
    if (published) {
      return {
        document: published,
        cards: cardsFor(published, rows),
        categoryLinks: categoryLinksFor(published, rows),
        development: false,
        pending: false,
      }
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
