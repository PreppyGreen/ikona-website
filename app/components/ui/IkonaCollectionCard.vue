<script setup lang="ts">
const props = withDefaults(defineProps<{
  title: string
  detail: string
  src: string
  webp?: string
  alt: string
  width: number
  height: number
  href?: string
  action?: string
}>(), {
  action: 'View collection',
  href: undefined,
  webp: undefined,
})

const tag = computed(() => props.href ? 'a' : 'div')
</script>

<template>
  <component :is="tag" class="ikona-collection-card" :href="tag === 'a' ? href : undefined">
    <div class="ikona-collection-media">
      <IkonaPhotograph
        :src="src"
        :webp="webp"
        :alt="alt"
        :width="width"
        :height="height"
        loading="lazy"
      /></div>
    <div class="ikona-collection-copy">
      <h3 class="ikona-product-title text-espresso">{{ title }}</h3>
      <p class="ikona-small mt-1 text-ink-soft">{{ detail }}</p>
      <span class="ikona-collection-action">
        {{ action }}
        <span class="ikona-collection-action-arrow" aria-hidden="true">→</span>
      </span>
    </div>
  </component>
</template>
