<script setup lang="ts">
import { parseEditorialDocument, publicEditorialPath } from '#shared/editorial/document'
import { publishedSource, selectPublishedEditorial } from '#shared/editorial/published'

const props = withDefaults(defineProps<{
  kind: string
  slug?: string
}>(), {
  slug: '',
})

const { data } = await useAsyncData(`published-editorial-${props.kind}-${props.slug}`, () => (
  queryCollection('editorial').where('draft', '=', false).all()
))

const rows = data.value ?? []
const record = selectPublishedEditorial(rows, props.kind, props.slug)
const slug = props.slug || String(record?.stem ?? '').split('/').at(-1) || ''
const document = record ? parseEditorialDocument(publishedSource(record), slug, 'published') : null

if (!document) {
  throw createError({ statusCode: 404, statusMessage: 'Not found' })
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

const cards = document.relatedArticles.flatMap((related) => {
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
</script>

<template>
  <EditorialDocument :document="document" :cards="cards" :category-links="categoryLinks" :fixture="false" />
</template>
