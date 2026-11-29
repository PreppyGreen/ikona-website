<script setup lang="ts">
type NoticeTone = 'success' | 'warning' | 'error' | 'information'

const props = defineProps<{
  tone: NoticeTone
}>()

const label = computed(() => {
  if (props.tone === 'success') return 'Success'
  if (props.tone === 'warning') return 'Warning'
  if (props.tone === 'error') return 'Error'
  return 'Information'
})

const toneClass = computed(() => {
  if (props.tone === 'success') return 'text-success'
  if (props.tone === 'warning') return 'text-warning'
  if (props.tone === 'error') return 'text-error'
  return 'text-espresso'
})
</script>

<template>
  <p :class="toneClass" class="ikona-small" :role="tone === 'error' ? 'alert' : 'status'">
    <span class="font-medium">{{ label }}.</span>
    <slot />
  </p>
</template>
