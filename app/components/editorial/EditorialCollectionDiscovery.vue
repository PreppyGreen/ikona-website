<script setup lang="ts">
import { collectionPages, type CollectionHandle } from '#shared/content/shop'
import { homePhotographs } from '../home/photography'

const props = withDefaults(defineProps<{
  handles: string[]
  viewAll?: boolean
  heading?: string
  intro?: string
}>(), {
  viewAll: false,
  heading: 'Discover the collection',
  intro: 'Prices and availability are shown on each product page.',
})

const frames = {
  'genius-wefts': homePhotographs.collections['genius-wefts'],
  'nano-extensions': homePhotographs.collections.nanos,
  'invisi-tapes': homePhotographs.collections['invisi-tapes'],
} as const

const cards = computed(() => (['genius-wefts', 'nano-extensions', 'invisi-tapes'] as const).flatMap((handle) => {
  if (!props.handles.includes(handle)) {
    return []
  }
  const page = collectionPages[handle as CollectionHandle]
  return [{ handle, title: page.title, detail: page.intro, image: frames[handle], href: `/collections/${handle}` }]
}))
</script>

<template>
  <section v-if="cards.length" class="editorial-discovery" aria-labelledby="editorial-discovery-heading">
    <h2 id="editorial-discovery-heading" class="ikona-h2 text-espresso">{{ heading }}</h2>
    <p v-if="intro" class="ikona-small mt-3 text-ink-soft">{{ intro }}</p>
    <ul class="editorial-discovery-list mt-6">
      <li v-for="card in cards" :key="card.handle">
        <a class="editorial-discovery-card" :href="card.href">
          <IkonaPhotograph
            :src="card.image.src"
            :webp="card.image.webp"
            :alt="card.image.alt"
            :width="card.image.width"
            :height="card.image.height"
            loading="lazy"
          />
          <span class="editorial-discovery-copy">
            <span class="ikona-product-title text-espresso">{{ card.title }}</span>
            <span class="ikona-small text-ink-soft">{{ card.detail }}</span>
            <span class="editorial-discovery-action">View collection <span aria-hidden="true">→</span></span>
          </span>
        </a>
      </li>
    </ul>
    <p v-if="viewAll" class="mt-6">
      <IkonaTextLink href="/collections/hair-extensions">View all extensions</IkonaTextLink>
    </p>
  </section>
</template>
