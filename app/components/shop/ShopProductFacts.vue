<script setup lang="ts">
import type { RetailProduct } from '#shared/shopify/retail-catalogue'
import { isProductHandle, shadeAvailabilitySummary } from '#shared/content/shop'
import { formatGbp } from '#shared/design/price'

const props = defineProps<{
  product: RetailProduct
  description: string | null
}>()

const open = ref(false)
const productHref = computed(() => isProductHandle(props.product.handle) ? `/products/${props.product.handle}` : null)
const formatted = computed(() => props.product.startingPrice ? formatGbp(props.product.startingPrice) : null)
const availableShades = computed(() => props.product.shades.filter(shade => shade.available).length)

const shadeSummary = computed(() => shadeAvailabilitySummary(props.product.shades.length, availableShades.value))

function lengthMark(label: string) {
  const inches = /^(\d+(?:\.\d+)?) inch$/.exec(label)
  return inches ? `${inches[1]}″` : label
}

const lengthSummary = computed(() => props.product.lengths.map(length => lengthMark(length.label)).join(' · '))
const lengthAccessible = computed(() => {
  const labels = props.product.lengths.map(length => length.label)
  if (labels.length < 2) {
    return labels[0] ?? ''
  }
  return `${labels.slice(0, -1).join(', ')} and ${labels.at(-1)}`
})

function shadeLabel(name: string, available: boolean) {
  return available ? name : `${name}, unavailable`
}
</script>

<template>
  <div class="ikona-shop-facts">
    <p v-if="description" class="ikona-body ikona-shop-description text-ink-soft">{{ description }}</p>
    <div class="ikona-shop-price-block">
      <p v-if="formatted" class="ikona-price ikona-shop-price text-espresso">From {{ formatted }}</p>
      <p v-else class="ikona-price ikona-shop-price text-espresso">Price unavailable</p>
      <p v-if="!product.available" class="ikona-small mt-1 text-ink-soft">Currently unavailable</p>
      <p v-else-if="product.incomplete" class="ikona-small mt-1 text-ink-soft">The full variant list was not returned.</p>
    </div>
    <ul
      v-if="product.shades.length > 0"
      class="ikona-shop-shades"
      :style="{ '--shade-count': String(product.shades.length) }"
      aria-label="Shades"
    >
      <li v-for="shade in product.shades" :key="shade.name">
        <span class="ikona-shade-preview" role="img" :aria-label="shadeLabel(shade.name, shade.available)" :data-available="shade.available ? 'true' : 'false'">
          <IkonaShadeImage
            v-if="shade.shadeHandle"
            :handle="shade.shadeHandle"
            alt=""
            class="aspect-[3/4] w-full object-cover"
            sizes="(min-width: 64rem) 4rem, 14vw"
          />
          <span v-else class="block aspect-[3/4] bg-stone" />
        </span>
      </li>
    </ul>
    <p v-if="shadeSummary" class="ikona-small ikona-shop-shade-summary text-ink-soft">{{ shadeSummary }}</p>
    <p v-if="lengthSummary" class="ikona-small ikona-shop-lengths text-espresso" :aria-label="lengthAccessible">
      <span aria-hidden="true">{{ lengthSummary }}</span>
    </p>
    <p v-if="product.packWeight" class="ikona-caption ikona-shop-pack text-espresso">{{ product.packWeight }}</p>
    <div class="ikona-shop-action">
      <IkonaButton v-if="productHref" :href="productHref">View product</IkonaButton>
      <IkonaButton v-else type="button" @click="open = true">View product</IkonaButton>
    </div>
    <IkonaDialog v-if="!productHref" :open="open" title="This product page is not published yet" @close="open = false">
      <p>View product does not open a product page.</p>
    </IkonaDialog>
  </div>
</template>
