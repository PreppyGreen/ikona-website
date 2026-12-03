<script setup lang="ts">
import type { EditorialFrame } from '#shared/editorial/document'
import { editorialFrame, imageWebp } from './frames'

const props = defineProps<{
  frame?: EditorialFrame
  heading?: string
  kicker?: string
  body?: string
  specs?: string[]
  action?: string
  href?: string
  reverse?: boolean
}>()

const image = computed(() => props.frame ? editorialFrame(props.frame) : null)
</script>

<template>
  <section v-if="heading" class="editorial-method" :class="{ 'editorial-split-reverse': reverse }">
    <IkonaPhotograph
      v-if="image"
      :src="image.src"
      :webp="imageWebp(image)"
      :alt="image.alt"
      :width="image.width"
      :height="image.height"
      loading="lazy"
    />
    <div class="editorial-split-copy">
      <h2 class="ikona-h2 text-espresso">{{ heading }}</h2>
      <p v-if="kicker" class="ikona-h3 mt-3 text-espresso">{{ kicker }}</p>
      <p v-if="body" class="ikona-body mt-4 text-espresso">{{ body }}</p>
      <ul v-if="specs?.length" class="mt-5 space-y-2">
        <li v-for="spec in specs" :key="spec" class="ikona-small text-espresso">{{ spec }}</li>
      </ul>
      <p v-if="action && href" class="mt-6">
        <IkonaButton :href="href">{{ action }}</IkonaButton>
      </p>
    </div>
  </section>
</template>
