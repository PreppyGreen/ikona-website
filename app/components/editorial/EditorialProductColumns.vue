<script setup lang="ts">
import type { EditorialFrame } from '#shared/editorial/document'
import { editorialFrame, imageWebp } from './frames'

const props = defineProps<{
  products?: { title: string, href: string, frame?: EditorialFrame }[]
}>()

const cards = computed(() => (props.products ?? []).flatMap((product) => {
  const image = product.frame ? editorialFrame(product.frame) : null
  return image ? [{ ...product, image }] : []
}))
</script>

<template>
  <ul v-if="cards.length" class="editorial-products">
    <li v-for="card in cards" :key="card.href">
      <a class="editorial-product-card" :href="card.href">
        <span class="editorial-product-media">
          <IkonaPhotograph
            :src="card.image.src"
            :webp="imageWebp(card.image)"
            :alt="card.image.alt"
            :width="card.image.width"
            :height="card.image.height"
            loading="lazy"
          />
        </span>
        <span class="ikona-product-title text-espresso">{{ card.title }}</span>
        <span class="editorial-discovery-action">Explore <span aria-hidden="true">→</span></span>
      </a>
    </li>
  </ul>
</template>
