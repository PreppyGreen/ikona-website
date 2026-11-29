<script setup lang="ts">
const props = withDefaults(defineProps<{
  label: string
  kind?: 'checkbox' | 'radio'
  name?: string
  value?: string
  modelValue?: boolean | string
}>(), {
  kind: 'checkbox',
  name: undefined,
  value: '',
  modelValue: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean | string]
}>()

const inputId = useId()
const checked = computed(() => props.kind === 'radio' ? props.modelValue === props.value : props.modelValue === true)

function onChange(event: Event) {
  const input = event.target as HTMLInputElement
  emit('update:modelValue', props.kind === 'radio' ? props.value : input.checked)
}
</script>

<template>
  <label class="ikona-option" :for="inputId" :data-selected="checked">
    <input
      :id="inputId"
      class="size-4 accent-burgundy"
      :type="kind"
      :name="name"
      :value="value"
      :checked="checked"
      @change="onChange"
    >
    <span class="ikona-small text-espresso">{{ label }}</span>
  </label>
</template>
