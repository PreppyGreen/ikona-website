<script setup lang="ts">
const props = withDefaults(defineProps<{
  label: string
  modelValue?: string
  type?: 'text' | 'email' | 'tel' | 'select' | 'file' | 'textarea'
  options?: { value: string, label: string }[]
  hint?: string
  error?: string
  autocomplete?: string
}>(), {
  modelValue: '',
  type: 'text',
  options: () => [],
  hint: '',
  error: '',
  autocomplete: undefined,
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const inputId = useId()
const describedBy = computed(() => props.error || props.hint ? `${inputId}-note` : undefined)

function onValue(event: Event) {
  const target = event.target
  if (target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement) {
    emit('update:modelValue', target.value)
  }
}
</script>

<template>
  <div>
    <label class="ikona-label text-espresso" :for="inputId">{{ label }}</label>
    <select
      v-if="type === 'select'"
      :id="inputId"
      class="ikona-select mt-2"
      :value="modelValue"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="describedBy"
      :autocomplete="autocomplete"
      @change="onValue"
    >
      <option v-for="option in options" :key="option.value" :value="option.value">
        {{ option.label }}
      </option>
    </select>
    <textarea
      v-else-if="type === 'textarea'"
      :id="inputId"
      class="ikona-field mt-2"
      :value="modelValue"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="describedBy"
      :autocomplete="autocomplete"
      @input="onValue"
    />
    <input
      v-else
      :id="inputId"
      class="ikona-field mt-2"
      :type="type"
      :value="type === 'file' ? undefined : modelValue"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="describedBy"
      :autocomplete="autocomplete"
      @input="type === 'file' ? undefined : onValue($event)"
    >
    <p v-if="error" :id="`${inputId}-note`" class="ikona-caption mt-2 text-error">{{ error }}</p>
    <p v-else-if="hint" :id="`${inputId}-note`" class="ikona-caption mt-2 text-ink-soft">{{ hint }}</p>
  </div>
</template>
