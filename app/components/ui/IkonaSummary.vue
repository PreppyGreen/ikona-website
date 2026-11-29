<script setup lang="ts">
defineProps<{
  rows: { label: string, value: string }[]
}>()
</script>

<template>
  <dl class="space-y-3">
    <div v-for="row in rows" :key="row.label" class="flex items-baseline justify-between gap-6">
      <dt class="ikona-small text-ink-soft">{{ row.label }}</dt>
      <dd class="ikona-price text-espresso">{{ row.value }}</dd>
    </div>
  </dl>
</template>
