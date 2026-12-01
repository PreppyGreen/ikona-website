<script setup lang="ts">
import type { ShopperBasket } from '#shared/shopify/shopper-basket'

defineProps<{
  basket: ShopperBasket
  busy: boolean
  prominent?: boolean
  drawer?: boolean
}>()

const emit = defineEmits<{
  checkout: []
}>()
</script>

<template>
  <section class="ikona-basket-summary" aria-label="Order summary">
    <div class="ikona-basket-summary-row">
      <p class="ikona-label text-espresso">Subtotal</p>
      <p class="ikona-price text-espresso" :class="{ 'ikona-basket-subtotal': prominent, 'ikona-basket-drawer-subtotal': drawer }">{{ basket.subtotal ?? 'Price unavailable' }}</p>
    </div>
    <p v-if="basket.taxesIncluded && basket.subtotal" class="ikona-caption text-ink-soft">Including VAT</p>
    <p class="ikona-caption text-ink-soft">Delivery calculated at checkout</p>
    <IkonaButton class="ikona-product-buy" full-width :disabled="busy || !basket.checkoutReady" :loading="busy" @click="emit('checkout')">Checkout</IkonaButton>
  </section>
</template>
