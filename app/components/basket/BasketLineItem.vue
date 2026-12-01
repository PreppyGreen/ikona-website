<script setup lang="ts">
import { shadePhotographs } from '#shared/content/shade-photography'
import { isProductHandle } from '#shared/content/shop'
import { quantityIncreaseDisabled, type ShopperBasketLine } from '#shared/shopify/shopper-basket'

const props = defineProps<{
  line: ShopperBasketLine
  busy: boolean
}>()

const emit = defineEmits<{
  quantity: [id: string, quantity: number]
  remove: [id: string]
}>()

const photograph = computed(() => shadePhotographs.find(item => item.handle === props.line.shadeHandle) ?? null)
const productHref = computed(() => props.line.productHandle && isProductHandle(props.line.productHandle) ? `/products/${props.line.productHandle}` : null)
const described = computed(() => [props.line.productTitle, props.line.shade, props.line.length].filter(Boolean).join(', '))
function onQuantity(event: Event) {
  const target = event.target
  if (!(target instanceof HTMLInputElement)) {
    return
  }
  emit('quantity', props.line.id, Number(target.value))
}

const increaseDisabled = computed(() => quantityIncreaseDisabled(props.line.quantity, props.line.quantityAvailable, props.line.available, props.busy))
</script>

<template>
  <article class="ikona-basket-line">
    <img
      v-if="photograph"
      class="ikona-basket-photo"
      :src="photograph.swatchSrc"
      :alt="photograph.alt"
      :width="photograph.width"
      :height="photograph.height"
      decoding="async"
    >
    <div v-else class="ikona-basket-photo bg-stone" aria-hidden="true" />
    <div class="min-w-0">
      <h3 class="ikona-product-title text-espresso">
        <a v-if="productHref" :href="productHref">{{ line.productTitle }}</a>
        <template v-else>{{ line.productTitle }}</template>
      </h3>
      <p v-if="line.shade || line.length" class="ikona-small mt-2 text-espresso">
        <span v-if="line.shade">{{ line.shade }}</span>
        <span v-if="line.shade && line.length"> · </span>
        <span v-if="line.length">{{ line.length }}</span>
      </p>
      <p v-if="line.packGrams" class="ikona-caption mt-1 text-ink-soft">
        {{ line.packGrams }} g per pack
        <template v-if="line.quantity > 1"> · {{ line.packGrams * line.quantity }} g total</template>
      </p>
      <p v-if="line.unitPrice && line.quantity > 1" class="ikona-small mt-2 text-espresso">{{ line.unitPrice }} per pack</p>
      <p v-if="!line.available" class="ikona-small mt-2 text-burgundy">This shade and length are currently unavailable.</p>
      <div class="ikona-basket-line-actions">
        <div class="ikona-product-stepper">
          <button type="button" :aria-label="`Decrease quantity of ${described}`" :disabled="busy || line.quantity <= 1" @click="emit('quantity', line.id, line.quantity - 1)">
            <span aria-hidden="true">−</span>
          </button>
          <input
            :value="line.quantity"
            :aria-label="`Quantity of ${described}`"
            inputmode="numeric"
            autocomplete="off"
            :disabled="busy || !line.available"
            type="text"
            @change="onQuantity"
          >
          <button type="button" :aria-label="`Increase quantity of ${described}`" :disabled="increaseDisabled" @click="emit('quantity', line.id, line.quantity + 1)">
            <span aria-hidden="true">+</span>
          </button>
        </div>
        <p v-if="line.lineTotal" class="ikona-price text-espresso">{{ line.lineTotal }}</p>
      </div>
      <button type="button" class="ikona-text-link mt-3" :disabled="busy" @click="emit('remove', line.id)">Remove</button>
    </div>
  </article>
</template>
