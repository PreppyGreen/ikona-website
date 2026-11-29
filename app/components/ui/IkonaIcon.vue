<script setup lang="ts">
defineProps<{
  name: 'search' | 'account' | 'basket'
}>()
</script>

<template>
  <svg v-if="name === 'search'" viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="ikona-icon">
    <circle cx="11" cy="11" r="6.25" />
    <path d="M15.8 15.8 20 20" />
  </svg>
  <svg v-else-if="name === 'account'" viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="ikona-icon">
    <circle cx="12" cy="8" r="3.25" />
    <path d="M5.75 19.25c1.15-2.9 3.3-4.25 6.25-4.25s5.1 1.35 6.25 4.25" />
  </svg>
  <svg v-else viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="ikona-icon">
    <path d="M6.75 8.5h10.5l-.85 10.25H7.6L6.75 8.5Z" />
    <path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" />
  </svg>
</template>
