<script setup lang="ts">
import type { EditorialFrame } from '#shared/editorial/document'
import { configuredPackWeights } from '#shared/shopify/retail-catalogue'
import { editorialFrame, imageWebp } from './frames'

const props = defineProps<{
  lengths?: { inches: string, title: string, meta: string, body: string, image?: EditorialFrame }[]
  notice?: string
  weightsIntro?: string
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
const weights = configuredPackWeights()
const packs = [
  { name: 'Genius Wefts', weight: weights['genius-weft'] },
  { name: 'Nanos', weight: weights['nano-extensions'] },
  { name: 'Invisi Tapes', weight: weights['invisi-tapes'] },
].filter(pack => pack.weight)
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
        <h3 class="ikona-h3 mt-3 text-espresso">{{ entry.title }}</h3>
        <p class="ikona-small mt-2 text-ink-soft">{{ entry.meta }}</p>
        <p class="ikona-body mt-3 text-espresso">{{ entry.body }}</p>
      </li>
    </ol>
    <p class="editorial-length-note ikona-small mt-6 text-ink-soft">{{ noticeText }}</p>
    <div v-if="packs.length" class="editorial-weights mt-10">
      <h3 class="ikona-h3 text-espresso">Understanding pack weights</h3>
      <p class="ikona-body mt-3 text-espresso">{{ weightsIntro || 'Pack weight and the number of packs you need are separate from the length you choose. A specialist can help you decide a quantity for your hair.' }}</p>
      <dl class="editorial-weight-list mt-5">
        <div v-for="pack in packs" :key="pack.name">
          <dt>{{ pack.name }}</dt>
          <dd>{{ pack.weight }}</dd>
        </div>
      </dl>
    </div>
  </section>
</template>
