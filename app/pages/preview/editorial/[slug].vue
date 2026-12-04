<script setup lang="ts">
import type { EditorialDocument } from '#shared/editorial/document'

interface PreviewCard {
  slug: string
  title: string
  description: string
  category: string
  hero: EditorialDocument['hero']
  href?: string
}

const route = useRoute()
const slug = computed(() => String(route.params.slug ?? ''))
const { data, error } = await useFetch<{ document?: EditorialDocument, cards?: PreviewCard[], categoryLinks?: { title: string, href: string }[], preview?: { title: string, description: string, status: string, body: string } }>(`/api/editorial/preview/${slug.value}`, {
  headers: { accept: 'application/json' },
})

if (error.value || !data.value) {
  throw createError({ statusCode: 404, statusMessage: 'Not found' })
}

const limit = Number(route.query.cards)
const cards = computed(() => {
  const items = data.value?.cards ?? []
  return Number.isInteger(limit) && limit > 0 ? items.slice(0, limit) : items
})
const preview = data.value.preview
if (preview) {
  useSeoMeta({
    title: preview.title,
    description: preview.description,
    robots: 'noindex, nofollow, noarchive',
  })
}
</script>

<template>
  <EditorialDocument v-if="data?.document" :document="data.document" :cards="cards" :category-links="data.categoryLinks" :fixture="data.document.category.startsWith('Technical')" />
  <article v-else-if="preview" class="bg-ivory text-espresso">
    <div class="ikona-container py-16">
      <p class="ikona-caption text-ink-soft">Unpublished editorial preview</p>
      <IkonaSectionHeading class="mt-6" :level="1" eyebrow="Editorial test" :title="preview.title" :intro="preview.description" />
      <p class="ikona-small mt-8 text-ink-soft">Status: {{ preview.status }}</p>
      <div class="ikona-body mt-8 max-w-3xl whitespace-pre-wrap">{{ preview.body }}</div>
    </div>
  </article>
</template>
