<script setup lang="ts">
const props = withDefaults(defineProps<{
  open: boolean
  title: string
  placement?: 'centre' | 'end'
  wide?: boolean
}>(), {
  placement: 'centre',
  wide: false,
})

const emit = defineEmits<{
  close: []
}>()

const dialog = ref<HTMLDialogElement | null>(null)
const titleId = useId()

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

watch(() => props.open, sync)
onMounted(() => sync(props.open))

function onClose() {
  emit('close')
}

function closeDialog() {
  dialog.value?.close()
}
</script>

<template>
  <dialog
    ref="dialog"
    class="ikona-dialog"
    :data-placement="placement"
    :data-wide="wide ? 'true' : 'false'"
    :aria-labelledby="titleId"
    @close="onClose"
  >
    <h2 :id="titleId" class="ikona-h4 text-espresso">{{ title }}</h2>
    <div class="ikona-body mt-4 text-espresso">
      <slot />
    </div>
    <div class="ikona-dialog-actions mt-6">
      <slot name="actions">
        <button type="button" class="ikona-button ikona-button-outline" @click="closeDialog">
          Close
        </button>
      </slot>
    </div>
  </dialog>
</template>
