<script setup lang="ts">
import type { EditorialDocument } from '#shared/editorial/document'
import { developmentCustomer } from '#shared/editorial/development'
import { parseEditorialDocument, publicEditorialPath } from '#shared/editorial/document'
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

const { data } = await useAsyncData(
  () => `published-editorial-${props.kind}-${props.slug}`,
  async () => {
    const rows = await queryCollection('editorial').where('draft', '=', false).all()
    const record = selectPublishedEditorial(rows, props.kind, props.slug)
    const publishedSlug = props.slug || String(record?.stem ?? '').split('/').at(-1) || ''
    const published = record ? parseEditorialDocument(publishedSource(record), publishedSlug, 'published') : null
    if (published) {
      return { document: published, rows, cards: [] as DevelopmentCard[], development: false }
    }
    if (!developmentOpen || !developmentCustomer(props.kind, props.slug)) {
      return null
    }
    try {
      const response = await $fetch<{ document: EditorialDocument, cards: DevelopmentCard[] }>('/api/dev/editorial-presentation', {
        query: { kind: props.kind, slug: props.slug },
      })
      return { document: response.document, rows: [], cards: response.cards ?? [], development: true }
    }
    catch {
      return null
    }
  },
  { watch: [() => props.kind, () => props.slug] },
)

const rows = data.value?.rows ?? []
const document = data.value?.document ?? null

if (!document) {
  throw createError({ statusCode: 404, statusMessage: 'Not found' })
}

if (import.meta.server && data.value?.development) {
  const event = useRequestEvent()
  if (event) {
    (event.context as { ikonaPreview?: boolean }).ikonaPreview = true
  }
}

const categoryLinks = document.categories.flatMap((related) => {
  const match = rows.find(row => String(row.stem ?? '').endsWith(`/${related}`) && row.draft === false && row.status === 'published')
  if (!match) {
    return []
  }
  const relatedDocument = parseEditorialDocument(publishedSource(match), related, 'published')
  if (!relatedDocument) {
    return []
  }
  return [{ title: relatedDocument.title, href: publicEditorialPath(relatedDocument.kind, relatedDocument.slug) }]
})

const publishedCards = document.relatedArticles.flatMap((related) => {
  const match = rows.find(row => String(row.stem ?? '').endsWith(`/${related}`) && row.draft === false && row.status === 'published')
  if (!match) {
    return []
  }
  const relatedDocument = parseEditorialDocument(publishedSource(match), related, 'published')
  if (!relatedDocument) {
    return []
  }
  return [{
    slug: relatedDocument.slug,
    title: relatedDocument.title,
    description: relatedDocument.description,
    category: relatedDocument.category,
    hero: relatedDocument.hero,
    href: publicEditorialPath(relatedDocument.kind, relatedDocument.slug),
  }]
})
const cards = data.value?.cards?.length ? data.value.cards : publishedCards
</script>

<template>
  <EditorialDocument :document="document" :cards="cards" :category-links="categoryLinks" :fixture="false" :review="false" />
</template>
