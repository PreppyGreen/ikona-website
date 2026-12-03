<script setup lang="ts">
import type { EditorialFrame } from '#shared/editorial/document'
import { editorialFrame, imageWebp } from './frames'

const props = defineProps<{ frame?: EditorialFrame }>()
const image = computed(() => props.frame ? editorialFrame(props.frame) : null)
</script>

<template>
  <figure v-if="image" class="editorial-bleed">
    <IkonaPhotograph
      :src="image.src"
      :webp="imageWebp(image)"
      :alt="image.alt"
      :width="image.width"
      :height="image.height"
      loading="lazy"
    /></figure>
</template>
