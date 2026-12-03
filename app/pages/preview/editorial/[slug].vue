<script setup lang="ts">
const route = useRoute()
const slug = computed(() => String(route.params.slug ?? ''))
const { data, error } = await useFetch(`/api/editorial/preview/${slug.value}`, {
  headers: { accept: 'application/json' },
})

if (error.value || !data.value) {
  throw createError({ statusCode: 404, statusMessage: 'Not found' })
}

const preview = data.value

useSeoMeta({
  title: preview.title,
  description: preview.description,
  robots: 'noindex, nofollow',
})
</script>

<template>
  <article class="bg-ivory text-espresso">
    <div class="ikona-container py-16">
      <p class="ikona-caption text-ink-soft">Unpublished editorial preview</p>
      <IkonaSectionHeading class="mt-6" :level="1" eyebrow="Editorial test" :title="preview.title" :intro="preview.description" />
      <p class="ikona-small mt-8 text-ink-soft">Status: {{ preview.status }}</p>
      <div class="ikona-body mt-8 max-w-3xl whitespace-pre-wrap">{{ preview.body }}</div>
    </div>
  </article>
</template>
