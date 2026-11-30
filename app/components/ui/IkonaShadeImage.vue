<script setup lang="ts">
import { shadePhotographs } from '#shared/content/shade-photography'

const props = withDefaults(defineProps<{
  handle: string
  sizes?: string
  alt?: string
}>(), {
  sizes: '(min-width: 64rem) 14rem, (min-width: 24rem) 30vw, 46vw',
  alt: undefined,
})

const photo = computed(() => {
  const match = shadePhotographs.find(shade => shade.handle === props.handle)
  if (!match) {
    throw new Error(`Missing shade photograph for ${props.handle}`)
  }
  return match
})
</script>

<template>
  <img
    :src="photo.src"
    :srcset="photo.srcset"
    :sizes="sizes"
    :width="photo.width"
    :height="photo.height"
    :alt="alt ?? photo.alt"
    class="block w-full"
    loading="lazy"
    decoding="async"
  >
</template>
