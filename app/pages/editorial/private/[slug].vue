<script setup lang="ts">
import type { EditorialDocument } from '#shared/editorial/document'

const route = useRoute()
const slug = computed(() => String(route.params.slug ?? ''))
const { data, error } = await useFetch<{ document?: EditorialDocument, cards?: { slug: string, title: string, description: string, category: string, hero: EditorialDocument['hero'], href?: string }[], categoryLinks?: { title: string, href: string }[] }>(`/api/editorial/preview/${slug.value}`, {
  headers: { accept: 'application/json' },
})

const document = data.value?.document
if (error.value || !document) {
  throw createError({ statusCode: 404, statusMessage: 'Not found' })
}
</script>

<template>
  <EditorialDocument :document="document" :cards="data?.cards" :category-links="data?.categoryLinks" :fixture="document.category.startsWith('Technical')" />
</template>
