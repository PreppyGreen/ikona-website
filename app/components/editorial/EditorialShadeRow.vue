<script setup lang="ts">
import { shadePhotographs } from '#shared/content/shade-photography'

defineProps<{
  heading?: string
  body?: string
  action?: string
  href?: string
}>()
</script>

<template>
  <section class="editorial-shades" aria-labelledby="editorial-shades-heading">
    <div class="editorial-measure-block">
      <h2 id="editorial-shades-heading" class="ikona-h2 text-espresso">{{ heading || 'The shade collection' }}</h2>
      <p v-if="body" class="ikona-body mt-4 text-espresso">{{ body }}</p>
    </div>
    <ul class="editorial-shade-list mt-8">
      <li v-for="shade in shadePhotographs" :key="shade.handle">
        <img :src="shade.src" :alt="shade.name" :width="shade.width" :height="shade.height" loading="lazy" decoding="async">
        <span class="ikona-small text-espresso">{{ shade.name }}</span>
      </li>
    </ul>
    <p v-if="action && href" class="editorial-measure-block mt-6">
      <IkonaTextLink :href="href">{{ action }}</IkonaTextLink>
    </p>
  </section>
</template>
