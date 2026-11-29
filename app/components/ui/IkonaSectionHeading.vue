<script setup lang="ts">
const props = withDefaults(defineProps<{
  eyebrow?: string
  title: string
  intro?: string
  level?: 1 | 2 | 3 | 4
  inverse?: boolean
}>(), {
  eyebrow: '',
  intro: '',
  level: 2,
  inverse: false,
})

const headingClass = computed(() => {
  if (props.level === 1) return 'ikona-h1'
  if (props.level === 3) return 'ikona-h3'
  if (props.level === 4) return 'ikona-h4'
  return 'ikona-h2'
})
</script>

<template>
  <header>
    <p v-if="eyebrow" class="ikona-eyebrow" :class="inverse ? 'text-champagne' : 'text-espresso'">
      {{ eyebrow }}
    </p>
    <component :is="`h${level}`" :class="[headingClass, inverse ? 'text-ivory' : 'text-espresso', eyebrow ? 'mt-3' : '']">
      {{ title }}
    </component>
    <p v-if="intro" class="ikona-intro mt-4" :class="inverse ? 'text-ivory' : 'text-espresso'">
      {{ intro }}
    </p>
  </header>
</template>
