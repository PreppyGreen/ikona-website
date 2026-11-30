<script setup lang="ts">
import type { RetailProduct } from '#shared/shopify/retail-catalogue'
import { productDescriptions, productPhotographs } from '#shared/content/shop'
import { homePhotographs } from '../home/photography'

const props = defineProps<{
  product: RetailProduct
}>()

const photograph = computed(() => {
  const key = productPhotographs[props.product.handle]
  return key ? homePhotographs.collections[key] : null
})

const description = computed(() => props.product.description ?? productDescriptions[props.product.handle] ?? null)
</script>

<template>
  <article class="ikona-shop-card">
    <img
      v-if="photograph"
      :src="photograph.src"
      :alt="photograph.alt"
      :width="photograph.width"
      :height="photograph.height"
      class="aspect-[4/5] w-full object-cover"
      loading="lazy"
      decoding="async"
    >
    <p v-else class="ikona-caption flex aspect-[4/5] items-end bg-stone p-4 text-espresso">Photograph to be supplied</p>
    <h3 class="ikona-product-title text-espresso">{{ product.title }}</h3>
    <ShopProductFacts :product="product" :description="description" />
  </article>
</template>
