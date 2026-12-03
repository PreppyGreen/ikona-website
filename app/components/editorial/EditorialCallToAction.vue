<script setup lang="ts">
const props = defineProps<{
  heading?: string
  body?: string
  eyebrow?: string
  primaryLabel: string
  primaryHref: string
  secondaryLabel?: string
  secondaryHref?: string
}>()

const showHeading = computed(() => {
  const heading = props.heading?.trim() ?? ''
  return heading.length > 0 && heading.toLowerCase() !== props.primaryLabel.trim().toLowerCase()
})
</script>

<template>
  <aside class="editorial-cta border border-line bg-stone p-6 text-left sm:p-8">
    <p v-if="eyebrow" class="ikona-eyebrow text-espresso">{{ eyebrow }}</p>
    <h2 v-if="showHeading" class="ikona-h3 text-espresso" :class="eyebrow ? 'mt-3' : ''">{{ heading }}</h2>
    <p v-if="body" class="ikona-body mt-3 text-espresso">{{ body }}</p>
    <div class="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
      <IkonaButton :href="primaryHref">{{ primaryLabel }}</IkonaButton>
      <IkonaTextLink v-if="secondaryLabel && secondaryHref" :href="secondaryHref">{{ secondaryLabel }}</IkonaTextLink>
    </div>
  </aside>
</template>
