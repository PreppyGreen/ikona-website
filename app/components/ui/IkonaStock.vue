<script setup lang="ts">
type StockStatus = 'in-stock' | 'low-stock' | 'out-of-stock'

const props = defineProps<{
  status: StockStatus
}>()

const label = computed(() => {
  if (props.status === 'in-stock') return 'In stock'
  if (props.status === 'low-stock') return 'Low stock'
  return 'Out of stock'
})

const tone = computed(() => {
  if (props.status === 'in-stock') return 'text-success'
  if (props.status === 'low-stock') return 'text-warning'
  return 'text-error'
})
</script>

<template>
  <p class="ikona-small" :class="tone">{{ label }}</p>
</template>
