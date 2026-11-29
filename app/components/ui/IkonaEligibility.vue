<script setup lang="ts">
defineProps<{
  eligible: boolean
}>()
</script>

<template>
  <p class="ikona-small text-espresso">
    {{ eligible ? 'Professional pricing' : 'Retail' }}
  </p>
</template>
