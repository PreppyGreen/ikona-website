<script setup lang="ts">
import { shadePhotographByCode } from '#shared/content/shade-photography'

const props = withDefaults(defineProps<{
  legend?: string
  options: { code: string, name: string }[]
  modelValue: string
}>(), {
  legend: 'Shade',
})

defineEmits<{
  'update:modelValue': [value: string]
}>()

const options = computed(() => props.options.map(option => ({
  value: option.code,
  label: option.name,
  detail: `Shade ${option.code}`,
  image: shadePhotographByCode(option.code)?.swatchSrc,
})))
</script>

<template>
  <IkonaOptionGroup
    swatch
    :legend="legend"
    :options="options"
    :model-value="modelValue"
    @update:model-value="$emit('update:modelValue', $event)"
  />
</template>
