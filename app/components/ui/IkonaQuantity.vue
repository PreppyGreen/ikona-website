<script setup lang="ts">
const props = withDefaults(defineProps<{
  modelValue: number
  min?: number
  max?: number
}>(), {
  min: 1,
  max: 99,
})

const emit = defineEmits<{
  'update:modelValue': [value: number]
}>()

const inputId = useId()

function setQuantity(value: number) {
  if (!Number.isFinite(value)) {
    return
  }
  const next = Math.min(props.max, Math.max(props.min, value))
  emit('update:modelValue', next)
}

function increase() {
  setQuantity(props.modelValue + 1)
}

function decrease() {
  setQuantity(props.modelValue - 1)
}

function onInput(event: Event) {
  const target = event.target
  if (!(target instanceof HTMLInputElement)) {
    return
  }
  setQuantity(Number(target.value))
}
</script>

<template>
  <div>
    <label class="ikona-label text-espresso" :for="inputId">Quantity</label>
    <div class="mt-3 flex items-center gap-3">
      <button
        type="button"
        class="ikona-button ikona-button-icon"
        :disabled="modelValue <= min"
        @click="decrease"
      >
        <span class="sr-only">Decrease quantity</span>
        <span aria-hidden="true">−</span>
      </button>
      <input
        :id="inputId"
        class="ikona-field w-16 text-center"
        inputmode="numeric"
        :value="modelValue"
        :min="min"
        :max="max"
        type="text"
        @change="onInput"
      >
      <button
        type="button"
        class="ikona-button ikona-button-icon"
        :disabled="modelValue >= max"
        @click="increase"
      >
        <span class="sr-only">Increase quantity</span>
        <span aria-hidden="true">+</span>
      </button>
    </div>
  </div>
</template>
