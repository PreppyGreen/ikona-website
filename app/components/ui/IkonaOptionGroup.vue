<script setup lang="ts">
const props = withDefaults(defineProps<{
  legend: string
  options: { value: string, label: string, detail?: string, image?: string }[]
  modelValue: string
  swatch?: boolean
}>(), {
  swatch: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const name = useId()

function choose(value: string) {
  emit('update:modelValue', value)
}
</script>

<template>
  <fieldset>
    <legend class="ikona-label text-espresso">{{ legend }}</legend>
    <div class="mt-3 flex flex-wrap gap-3" role="presentation">
      <label
        v-for="option in options"
        :key="option.value"
        class="ikona-option"
        :data-selected="modelValue === option.value"
      >
        <input
          type="radio"
          class="size-4 accent-burgundy"
          :name="name"
          :value="option.value"
          :checked="modelValue === option.value"
          @change="choose(option.value)"
        >
        <span v-if="swatch" class="ikona-swatch" aria-hidden="true">
          <img v-if="option.image" :src="option.image" alt="" width="44" height="44">
        </span>
        <span>
          <span class="ikona-small block text-espresso">{{ option.label }}</span>
          <span v-if="option.detail" class="ikona-caption block text-ink-soft">{{ option.detail }}</span>
        </span>
      </label>
    </div>
    <p v-if="props.swatch" class="ikona-caption mt-3 text-ink-soft">
      {{ options.some(option => option.image) ? 'Provisional shade photographs. Not a commercial colour reference.' : 'Shade photographs are supplied separately. This swatch is a placeholder.' }}
    </p>
  </fieldset>
</template>
