<script setup lang="ts">
defineProps<{
  kicker?: string
  heading?: string
  body?: string
  action?: string
  href?: string
}>()
</script>

<template>
  <section v-if="heading" class="editorial-closing bg-burgundy text-champagne">
    <p v-if="body" class="editorial-closing-lead">{{ body }}</p>
    <h2 class="editorial-closing-title" :class="{ 'mt-4': body }">{{ heading }}</h2>
    <p v-if="kicker" class="ikona-eyebrow mt-5">{{ kicker }}</p>
    <p v-if="action && href" class="mt-8">
      <IkonaButton variant="champagne" :href="href">{{ action }}</IkonaButton>
    </p>
  </section>
</template>
