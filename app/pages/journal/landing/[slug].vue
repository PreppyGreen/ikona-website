<script setup lang="ts">
const slug = computed(() => String(useRoute().params.slug ?? ''))
</script>

<template>
  <EditorialPublished kind="landing" :slug="slug" />
</template>
