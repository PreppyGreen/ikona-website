<script setup lang="ts">
defineProps<{
  steps?: { title: string, body: string }[]
}>()
</script>

<template>
  <ol v-if="steps?.length" class="editorial-process">
    <li v-for="(step, index) in steps" :key="step.title">
      <span class="editorial-process-index" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
      <h3 class="ikona-h3 text-espresso">{{ step.title }}</h3>
      <p class="ikona-body mt-2 text-espresso">{{ step.body }}</p>
    </li>
  </ol>
</template>
