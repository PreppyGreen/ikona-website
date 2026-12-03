<script setup lang="ts">
import type { EditorialFrame } from '#shared/editorial/document'
import { editorialFrame, imageWebp } from './frames'

const props = defineProps<{
  lengths?: { inches: string, title: string, meta: string, body: string, image?: EditorialFrame }[]
  notice?: string
}>()

function photograph(frame?: EditorialFrame) {
  return frame ? editorialFrame(frame) : null
}

const entries = computed(() => props.lengths?.length
  ? props.lengths
  : [
      { inches: '20', title: 'Effortless elegance', meta: 'Approximately 51 cm.', body: 'Explore a beautifully balanced look with added length and movement.' },
      { inches: '22', title: 'Beautiful impact', meta: 'Approximately 56 cm.', body: 'Discover a longer silhouette with a little more drama.' },
      { inches: '24', title: 'Make a statement', meta: 'Approximately 61 cm.', body: 'Explore our longest length for a more expressive transformation.' },
    ])
const noticeText = computed(() => props.notice || 'Illustrative length guide. Finished length will vary depending on your height, natural hair, fitting position and styling.')
</script>

<template>
  <section class="editorial-lengths" aria-label="Length comparison">
    <ol class="editorial-length-cards">
      <li v-for="entry in entries" :key="entry.inches">
        <IkonaPhotograph
          v-if="photograph(entry.image)"
          class="editorial-length-photo"
          :src="photograph(entry.image)?.src || ''"
          :webp="photograph(entry.image) ? imageWebp(photograph(entry.image)!) : undefined"
          :alt="photograph(entry.image)?.alt || ''"
          :width="photograph(entry.image)?.width || 0"
          :height="photograph(entry.image)?.height || 0"
          loading="lazy"
        />
        <p class="editorial-length-figure">{{ entry.inches }}<span> inch</span></p>
        <h3 class="ikona-h3 mt-3 text-burgundy">{{ entry.title }}</h3>
        <p class="ikona-small mt-2 text-ink-soft">{{ entry.meta }}</p>
        <p class="ikona-body mt-3 text-espresso">{{ entry.body }}</p>
      </li>
    </ol>
    <p class="editorial-length-note ikona-small mt-6 text-ink-soft">{{ noticeText }}</p>
  </section>
</template>
