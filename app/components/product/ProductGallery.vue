<script setup lang="ts">
const props = defineProps<{
  frames: {
    id: string
    src: string
    webp?: string
    srcset?: string
    sizes: string
    alt: string
    width: number
    height: number
    fit: 'cover' | 'contain'
    caption: string
  }[]
  modelValue: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const enlarged = ref(false)
const dialog = ref<HTMLDialogElement | null>(null)
const titleId = useId()

const index = computed(() => {
  const found = props.frames.findIndex(frame => frame.id === props.modelValue)
  return found >= 0 ? found : 0
})
const current = computed(() => props.frames[index.value] ?? null)

function choose(id: string) {
  emit('update:modelValue', id)
}

function step(delta: number) {
  const count = props.frames.length
  if (count < 2) {
    return
  }
  const frame = props.frames[(index.value + delta + count) % count]
  if (frame) {
    emit('update:modelValue', frame.id)
  }
}

function sync(open: boolean) {
  const element = dialog.value
  if (!element) {
    return
  }
  if (open && !element.open) {
    element.showModal()
  }
  if (!open && element.open) {
    element.close()
  }
}

watch(enlarged, sync)
onMounted(() => sync(enlarged.value))

function onDialogClose() {
  enlarged.value = false
}

function closeDialog() {
  dialog.value?.close()
}

function onKey(event: KeyboardEvent) {
  if (event.key === 'ArrowRight') {
    event.preventDefault()
    step(1)
  }
  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    step(-1)
  }
}

function thumbLabel(id: string) {
  return id === 'shade' ? 'Show the shade photograph' : 'Show the product photograph'
}
</script>

<template>
  <div v-if="current" class="ikona-product-gallery">
    <div class="ikona-product-frame">
      <IkonaPhotograph
        class="ikona-product-photo"
        :src="current.src"
        :webp="current.webp"
        :srcset="current.srcset"
        :sizes="current.sizes"
        :alt="current.alt"
        :width="current.width"
        :height="current.height"
        :data-fit="current.fit"
        :style="current.fit === 'contain' ? { '--photo-width': `${current.width}px` } : undefined"
        fetchpriority="high"
      /></div>
    <p class="ikona-caption ikona-product-caption text-ink-soft">{{ current.caption }}</p>
    <ul v-if="frames.length > 1" class="ikona-product-thumbs">
      <li v-for="frame in frames" :key="frame.id">
        <button
          type="button"
          class="ikona-product-thumb"
          :aria-pressed="frame.id === current.id"
          :aria-label="thumbLabel(frame.id)"
          @click="choose(frame.id)"
        >
          <img
            :src="frame.src"
            :srcset="frame.srcset"
            sizes="4.5rem"
            alt=""
            :width="frame.width"
            :height="frame.height"
            decoding="async"
          >
        </button>
      </li>
    </ul>
    <button type="button" class="ikona-button ikona-button-text ikona-product-enlarge-control" @click="enlarged = true">
      Enlarge photograph
    </button>
    <dialog
      ref="dialog"
      class="ikona-product-lightbox"
      :aria-labelledby="titleId"
      @close="onDialogClose"
      @keydown="onKey"
    >
      <div class="ikona-product-lightbox-bar">
        <h2 :id="titleId" class="sr-only">Photograph</h2>
        <button type="button" class="ikona-product-lightbox-close" aria-label="Close" @click="closeDialog">
          <IkonaIcon name="close" />
        </button>
      </div>
      <div class="ikona-product-lightbox-stage">
        <button type="button" class="ikona-product-lightbox-nav" aria-label="Previous photograph" :disabled="frames.length < 2" @click="step(-1)">
          <span aria-hidden="true">←</span>
        </button>
        <img
          class="ikona-product-lightbox-photo"
          :src="current.src"
          :srcset="current.srcset"
          :sizes="current.sizes"
          :alt="current.alt"
          :width="current.width"
          :height="current.height"
          :style="{ '--photo-width': `${current.width}px` }"
        >
        <button type="button" class="ikona-product-lightbox-nav" aria-label="Next photograph" :disabled="frames.length < 2" @click="step(1)">
          <span aria-hidden="true">→</span>
        </button>
      </div>
      <p class="ikona-caption ikona-product-lightbox-count">{{ current.caption }}</p>
      <p class="ikona-caption ikona-product-lightbox-count" aria-live="polite">{{ index + 1 }} of {{ frames.length }}</p>
    </dialog>
  </div>
  <p v-else class="ikona-product-frame ikona-caption flex items-end bg-stone p-4 text-espresso">Photograph to be supplied</p>
</template>
