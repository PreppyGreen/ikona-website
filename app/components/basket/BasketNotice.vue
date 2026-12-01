<script setup lang="ts">
import { isStockAdjustmentMessage } from '#shared/shopify/shopper-basket'

defineProps<{
  message: string | null
}>()
</script>

<template>
  <p
    v-if="message"
    role="status"
    :class="isStockAdjustmentMessage(message) ? 'ikona-basket-notice' : 'ikona-small text-espresso'"
  >{{ message }}</p>
</template>
