<script setup lang="ts">
defineProps<{
  title: string
  summary?: string
  packWeight?: string
}>()
</script>

<template>
  <article class="flex h-full flex-col border border-line bg-ivory">
    <div class="flex aspect-[4/5] items-end bg-stone p-4">
      <slot name="media">
        <p class="ikona-caption text-espresso">Photograph to be supplied</p>
      </slot>
    </div>
    <div class="flex flex-1 flex-col gap-3 p-4">
      <h3 class="ikona-product-title text-espresso">{{ title }}</h3>
      <p v-if="summary" class="ikona-small text-ink-soft">{{ summary }}</p>
      <p v-if="packWeight" class="ikona-caption text-espresso">Pack weight {{ packWeight }}</p>
      <slot name="price" />
      <div class="mt-auto">
        <slot />
      </div>
    </div>
  </article>
</template>
