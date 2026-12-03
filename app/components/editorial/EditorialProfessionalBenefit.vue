<script setup lang="ts">
defineProps<{
  heading?: string
  body?: string
  action?: string
  href?: string
  secondary?: string
  secondaryHref?: string
}>()
</script>

<template>
  <section v-if="heading" class="editorial-benefit bg-burgundy text-champagne">
    <p class="ikona-eyebrow">IKONA Professional</p>
    <h2 class="editorial-benefit-figure mt-4">{{ heading }}</h2>
    <p v-if="body" class="ikona-body mt-4">{{ body }}</p>
    <div class="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
      <IkonaButton v-if="action && href" variant="champagne" :href="href">{{ action }}</IkonaButton>
      <a v-if="secondary && secondaryHref" class="editorial-benefit-secondary" :href="secondaryHref">{{ secondary }}</a>
    </div>
  </section>
</template>
