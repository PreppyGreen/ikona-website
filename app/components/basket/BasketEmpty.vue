<script setup lang="ts">
defineProps<{
  heading?: 'page' | 'drawer'
}>()
</script>

<template>
  <div class="ikona-basket-empty">
    <IkonaIcon name="basket" />
    <h1 v-if="heading === 'page'" class="ikona-h1 text-espresso">Your basket is empty</h1>
    <h3 v-else-if="heading === 'drawer'" class="ikona-h3 text-espresso">Your basket is empty</h3>
    <p class="ikona-body text-ink-soft">Discover the IKONA collection and find your perfect shade, length and application method.</p>
    <a class="ikona-button ikona-button-burgundy" href="/shop">Explore the collection</a>
  </div>
</template>
