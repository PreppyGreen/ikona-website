<script setup lang="ts">
import type { EditorialBlock } from '#shared/editorial/document'

defineProps<{
  blocks: EditorialBlock[]
}>()

function textOf(block: EditorialBlock) {
  return (block.parts ?? []).map(part => part.text).join('')
}
</script>

<template>
  <details class="editorial-review">
    <summary>Approval notes</summary>
    <div class="editorial-review-body">
      <p>These notes are for review. They are omitted from the customer-facing page.</p>
      <template v-for="(block, index) in blocks" :key="index">
        <h2 v-if="block.type === 'heading'">{{ textOf(block) }}</h2>
        <p v-else-if="block.type === 'paragraph'">{{ textOf(block) }}</p>
      </template>
    </div>
  </details>
</template>
