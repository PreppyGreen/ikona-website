<script setup lang="ts">
defineProps<{
  heading?: string
  body?: string
  action?: string
  href?: string
}>()
</script>

<template>
  <section v-if="heading" class="editorial-stone">
    <h2 class="ikona-h2 text-espresso">{{ heading }}</h2>
    <p v-if="body" class="ikona-body mt-5 text-espresso">{{ body }}</p>
    <p v-if="action && href" class="mt-8">
      <IkonaButton :href="href">{{ action }}</IkonaButton>
    </p>
  </section>
</template>
