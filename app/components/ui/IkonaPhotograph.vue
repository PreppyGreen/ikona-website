<script setup lang="ts">
defineOptions({ inheritAttrs: false })

withDefaults(defineProps<{
  src: string
  webp?: string
  alt: string
  width: number | string
  height: number | string
  loading?: 'eager' | 'lazy'
  fetchpriority?: 'high' | 'low' | 'auto'
}>(), {
  webp: undefined,
  loading: undefined,
  fetchpriority: undefined,
})

const attrs = useAttrs()
</script>

<template>
  <picture class="ikona-photograph">
    <source v-if="webp" :srcset="webp" type="image/webp">
    <img
      v-bind="attrs"
      :src="src"
      :alt="alt"
      :width="width"
      :height="height"
      :loading="loading"
      :fetchpriority="fetchpriority"
      decoding="async"
    >
  </picture>
</template>
