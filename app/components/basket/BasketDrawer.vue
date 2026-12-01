<script setup lang="ts">
const basketState = useBasket()
const { packs, notice, busy, loaded, loadFailed, open, setQuantity, checkout, closeDrawer: closeBasket, takeFocus } = basketState
const dialog = ref<HTMLDialogElement | null>(null)
const titleId = useId()
let returnFocus: HTMLElement | null = null

function sync(open: boolean) {
  const element = dialog.value
  if (!element) {
    return
  }
  if (open && !element.open) {
    const opener = takeFocus()
    returnFocus = opener ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null)
    element.showModal()
  }
  if (!open && element.open) {
    element.close()
  }
}

watch(open, async (value) => {
  await nextTick()
  sync(value)
})
onMounted(() => sync(basketState.open.value))

function onClose() {
  closeBasket()
  returnFocus?.focus()
  returnFocus = null
}

function closeDrawer() {
  dialog.value?.close()
}

const basket = computed(() => basketState.basket.value)
</script>

<template>
  <dialog
    ref="dialog"
    class="ikona-basket-drawer"
    :aria-labelledby="titleId"
    @close="onClose"
  >
    <header class="ikona-basket-drawer-bar">
      <div>
        <h2 :id="titleId" class="ikona-h3 text-espresso">Your basket</h2>
        <p v-if="basket.lines.length > 0" class="ikona-small mt-1 text-ink-soft">{{ packs }}</p>
      </div>
      <button type="button" class="ikona-product-lightbox-close" aria-label="Close" @click="closeDrawer">
        <IkonaIcon name="close" />
      </button>
    </header>
    <div v-if="open" class="ikona-basket-drawer-body">
      <BasketNotice :message="notice" />
      <BasketEmpty v-if="loaded && !loadFailed && basket.lines.length === 0" heading="drawer" />
      <BasketLineItem
        v-for="line in basket.lines"
        :key="line.id"
        :line="line"
        :busy="busy"
        @quantity="setQuantity"
        @remove="setQuantity($event, 0)"
      />
    </div>
    <footer v-if="open && basket.lines.length > 0" class="ikona-basket-drawer-foot">
      <BasketSummary :basket="basket" :busy="busy" drawer @checkout="checkout" />
      <a class="ikona-text-link" href="/basket" @click="closeDrawer">View basket</a>
      <a class="ikona-text-link" href="/shop" @click="closeDrawer">Continue shopping</a>
    </footer>
  </dialog>
</template>
