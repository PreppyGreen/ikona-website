<script setup lang="ts">
defineProps<{
  open: boolean
  message: string
}>()

defineEmits<{
  close: []
}>()
</script>

<template>
  <div
    v-if="open"
    class="ikona-sticky-action fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-4"
    role="status"
  >
    <p class="ikona-small text-espresso">{{ message }}</p>
    <button type="button" class="ikona-button ikona-button-outline" @click="$emit('close')">
      Dismiss
    </button>
  </div>
</template>
