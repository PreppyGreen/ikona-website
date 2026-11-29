<script setup lang="ts">
import { formatGbp } from '#shared/design/price'

const props = withDefaults(defineProps<{
  amount: string
  retailAmount?: string | null
  professional?: boolean
}>(), {
  retailAmount: null,
  professional: false,
})

const formatted = computed(() => formatGbp(props.amount))
const retailFormatted = computed(() => props.retailAmount ? formatGbp(props.retailAmount) : null)
</script>

<template>
  <div>
    <p v-if="professional" class="ikona-eyebrow text-espresso">Professional pricing</p>
    <p v-if="formatted" class="ikona-price mt-1 text-espresso">{{ formatted }}</p>
    <p v-else class="ikona-price mt-1 text-espresso">Price unavailable</p>
    <p v-if="professional && retailFormatted" class="ikona-caption mt-1 text-ink-soft">
      Retail {{ retailFormatted }}
    </p>
  </div>
</template>
