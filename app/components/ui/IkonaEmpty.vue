<script setup lang="ts">
defineProps<{
  title: string
  description: string
}>()
</script>

<template>
  <div class="border border-line bg-ivory px-6 py-12 text-center">
    <p class="ikona-h4 text-espresso">{{ title }}</p>
    <p class="ikona-body mx-auto mt-3 max-w-md text-ink-soft">{{ description }}</p>
    <div class="mt-6">
      <slot />
    </div>
  </div>
</template>
