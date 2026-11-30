<script setup lang="ts">
withDefaults(defineProps<{
  tag?: 'h1' | 'p'
}>(), {
  tag: 'p',
})
</script>

<template>
  <component :is="tag" class="ikona-hero">
    <span class="ikona-hero-line">Where hair </span><span class="ikona-hero-line">becomes <span class="ikona-hero-accent">iconic.</span></span>
  </component>
</template>
