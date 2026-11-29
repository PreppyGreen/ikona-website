<script setup lang="ts">
defineProps<{
  title: string
  shade: string
  length: string
  quantity: number
  amount: string
}>()
</script>

<template>
  <article class="grid grid-cols-[4.5rem_1fr] gap-4 border-b border-line py-4">
    <div class="aspect-[4/5] bg-stone" aria-hidden="true" />
    <div>
      <h3 class="ikona-product-title text-espresso">{{ title }}</h3>
      <p class="ikona-small mt-2 text-espresso">{{ shade }}, {{ length }}, quantity {{ quantity }}</p>
      <p class="ikona-price mt-2 text-espresso">{{ amount }}</p>
    </div>
  </article>
</template>
