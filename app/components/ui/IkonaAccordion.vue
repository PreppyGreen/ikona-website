<script setup lang="ts">
defineProps<{
  items: { id: string, title: string, body: string }[]
}>()
</script>

<template>
  <div class="divide-y divide-line border-y border-line">
    <details v-for="item in items" :key="item.id" class="group py-1">
      <summary class="ikona-small flex min-h-11 cursor-pointer list-none items-center justify-between text-espresso">
        {{ item.title }}
        <span aria-hidden="true" class="text-ink-soft group-open:hidden">+</span>
        <span aria-hidden="true" class="hidden text-ink-soft group-open:inline">−</span>
      </summary>
      <p class="ikona-body whitespace-pre-line pb-4 text-ink-soft">{{ item.body }}</p>
    </details>
  </div>
</template>
