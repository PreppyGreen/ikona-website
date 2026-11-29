<script setup lang="ts">
defineProps<{
  href: string
}>()
</script>

<template>
  <a :href="href" class="ikona-text-link">
    <slot />
    <span aria-hidden="true">→</span>
  </a>
</template>
