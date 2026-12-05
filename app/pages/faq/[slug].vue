<script setup lang="ts">
const slug = computed(() => String(useRoute().params.slug ?? ''))
</script>

<template>
  <EditorialPublished kind="faq" :slug="slug" />
</template>
