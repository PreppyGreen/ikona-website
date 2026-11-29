<script setup lang="ts">
defineOptions({ inheritAttrs: false })

type ButtonVariant = 'burgundy' | 'champagne' | 'outline' | 'inverse' | 'text' | 'icon'

const props = withDefaults(defineProps<{
  variant?: ButtonVariant
  type?: 'button' | 'submit' | 'reset'
  href?: string
  disabled?: boolean
  loading?: boolean
  fullWidth?: boolean
  label?: string
}>(), {
  variant: 'burgundy',
  type: 'button',
  disabled: false,
  loading: false,
  fullWidth: false,
  href: undefined,
  label: undefined,
})

const attrs = useAttrs()
const inactive = computed(() => props.disabled || props.loading)
const tag = computed(() => props.href && !inactive.value ? 'a' : 'button')
const classes = computed(() => [
  'ikona-button',
  `ikona-button-${props.variant}`,
  props.fullWidth ? 'ikona-button-full' : '',
])
</script>

<template>
  <component
    :is="tag"
    v-bind="attrs"
    :class="classes"
    :href="tag === 'a' ? href : undefined"
    :type="tag === 'button' ? type : undefined"
    :disabled="tag === 'button' ? inactive : undefined"
    :aria-busy="loading || undefined"
    :aria-label="variant === 'icon' ? label : undefined"
  >
    <slot />
    <span v-if="loading" class="sr-only">Loading</span>
  </component>
</template>
