<script setup lang="ts">
const props = withDefaults(defineProps<{
  legend?: string
  options: { value: string, label: string }[]
  modelValue: string
}>(), {
  legend: 'Length',
})

defineEmits<{
  'update:modelValue': [value: string]
}>()
</script>

<template>
  <IkonaOptionGroup
    :legend="props.legend"
    :options="props.options"
    :model-value="modelValue"
    @update:model-value="$emit('update:modelValue', $event)"
  />
</template>
