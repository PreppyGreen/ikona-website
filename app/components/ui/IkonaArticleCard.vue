<script setup lang="ts">
const props = withDefaults(defineProps<{
  category: string
  title: string
  description: string
  src: string
  webp?: string
  alt: string
  width: number
  height: number
  href?: string
  action?: string
  level?: 2 | 3 | 4
  loading?: 'eager' | 'lazy'
}>(), {
  action: 'Read article',
  level: 3,
  href: undefined,
  webp: undefined,
  loading: 'lazy',
})

const tag = computed(() => props.href ? 'a' : 'div')
</script>

<template>
  <component :is="tag" class="ikona-article-card" :href="tag === 'a' ? href : undefined">
    <span class="ikona-article-media">
      <IkonaPhotograph
        :src="src"
        :webp="webp"
        :alt="alt"
        :width="width"
        :height="height"
        :loading="loading"
        :fetchpriority="loading === 'eager' ? 'high' : undefined"
      /></span>
    <p class="ikona-eyebrow mt-4 text-espresso">{{ category }}</p>
    <component :is="`h${level}`" class="ikona-h4 ikona-article-title mt-3 text-espresso">{{ title }}</component>
    <p class="ikona-small mt-3 text-espresso">{{ description }}</p>
    <span class="ikona-article-action">
      {{ action }}
      <span class="ikona-article-action-arrow" aria-hidden="true">→</span>
    </span>
  </component>
</template>
