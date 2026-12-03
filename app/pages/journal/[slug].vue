<script setup lang="ts">
const route = useRoute()
const slug = computed(() => {
  const value = route.params.slug
  return Array.isArray(value) ? value[0] ?? '' : typeof value === 'string' ? value : ''
})
</script>

<template>
  <EditorialPublished v-if="slug" :key="slug" kind="article" :slug="slug" />
</template>
