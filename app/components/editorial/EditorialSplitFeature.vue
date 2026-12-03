<script setup lang="ts">
import type { EditorialFrame } from '#shared/editorial/document'
import { editorialFrame, imageWebp } from './frames'

const props = defineProps<{
  frame?: EditorialFrame
  heading?: string
  kicker?: string
  body?: string
  action?: string
  href?: string
  reverse?: boolean
}>()

const image = computed(() => props.frame ? editorialFrame(props.frame) : null)
</script>

<template>
  <section v-if="image" class="editorial-split" :class="{ 'editorial-split-reverse': reverse, 'editorial-split-equal': heading === 'Luxury in the details' }">
    <div class="editorial-split-media">
      <IkonaPhotograph
        :src="image.src"
        :webp="imageWebp(image)"
        :alt="image.alt"
        :width="image.width"
        :height="image.height"
        loading="lazy"
      />
    </div>
    <div class="editorial-split-copy">
      <p v-if="kicker" class="ikona-eyebrow text-espresso">{{ kicker }}</p>
      <h2 v-if="heading" class="ikona-h2 mt-3 text-espresso">{{ heading }}</h2>
      <p v-if="body" class="ikona-body mt-4 text-espresso">{{ body }}</p>
      <p v-if="action && href" class="mt-6">
        <IkonaTextLink :href="href">{{ action }}</IkonaTextLink>
      </p>
    </div>
  </section>
</template>
