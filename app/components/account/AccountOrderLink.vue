<script setup lang="ts">
import type { PublicOrderSummary } from '#shared/shopify/account-view'
import { displayAmount } from '#shared/shopify/account-view'

defineProps<{
  order: PublicOrderSummary
}>()
</script>

<template>
  <a class="ikona-account-order" :href="`/account/orders/${order.id}`">
    <span class="ikona-body text-espresso">{{ order.name }}</span>
    <span class="ikona-small text-ink-soft">{{ order.date }}</span>
    <span class="ikona-small text-ink-soft">{{ order.status }}</span>
    <span class="ikona-price text-espresso">{{ displayAmount(order.total, order.currencyCode) }}</span>
    <span class="ikona-account-view">View order</span>
  </a>
</template>
