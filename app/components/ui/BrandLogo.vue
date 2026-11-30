<script setup lang="ts">
const props = withDefaults(defineProps<{
  variant?: 'compact' | 'stacked'
  tone?: 'champagne' | 'burgundy'
  label?: string
}>(), {
  variant: 'compact',
  tone: 'champagne',
  label: 'IKONA Hair',
})

const frames = {
  compact: { width: 3842, height: 736 },
  stacked: { width: 3842, height: 1176.39 },
} as const

const src = computed(() => `/brand/ikona-wordmark-${props.variant}-${props.tone}.svg`)
</script>

<template>
  <img
    :src="src"
    :alt="label"
    :width="frames[variant].width"
    :height="frames[variant].height"
    class="ikona-brand-logo"
    :data-variant="variant"
    decoding="async"
  >
</template>
