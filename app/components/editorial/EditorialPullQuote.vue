<script setup lang="ts">
defineProps<{ body?: string }>()
</script>

<template>
  <blockquote v-if="body" class="editorial-quote">
    <p>{{ body }}</p>
  </blockquote>
</template>
