<script setup lang="ts">
import type { RetailProductDetail } from '#shared/shopify/retail-product'
import { shadePhotographs } from '#shared/content/shade-photography'
import { shadeAvailabilitySummary } from '#shared/content/shop'
import { combinedGrams, gramsPerPack } from '#shared/design/pack'
import { formatGbp, multiplyGbp } from '#shared/design/price'
import { stickyPurchaseVisible } from '#shared/design/sticky-purchase'

const props = defineProps<{
  product: RetailProductDetail
  shade: string
  length: string
  description: string | null
  busy: boolean
  notice: { tone: 'success' | 'error' | 'warning', text: string } | null
}>()

const emit = defineEmits<{
  'update:shade': [value: string]
  'update:length': [value: string]
  add: [quantity: number]
}>()

const quantity = ref(1)
const action = ref<HTMLElement | null>(null)
const sticky = ref(false)
const ready = ref(false)
const shadeGuide = ref(false)
const lengthGuide = ref(false)
const developmentGuides = useDevelopmentEditorial()
const quantityId = useId()
const shadeGroup = useId()
const lengthGroup = useId()
let media: MediaQueryList | null = null
let overlayObserver: MutationObserver | null = null

const variant = computed(() => props.product.variants.find(item => item.shade === props.shade && item.length === props.length) ?? null)
const unitAmount = computed(() => variant.value?.price ?? null)
const unitPrice = computed(() => unitAmount.value ? formatGbp(unitAmount.value) : null)
const merchandiseAmount = computed(() => unitAmount.value ? multiplyGbp(unitAmount.value, quantity.value) : null)
const merchandisePrice = computed(() => merchandiseAmount.value ? formatGbp(merchandiseAmount.value) : null)
const stock = computed(() => variant.value?.available && variant.value.quantityAvailable !== 0 ? 'in-stock' as const : 'out-of-stock' as const)
const purchasable = computed(() => stock.value === 'in-stock' && Boolean(unitPrice.value) && !props.product.incomplete)
const canAdd = computed(() => purchasable.value && !props.busy)
const buttonLabel = computed(() => stock.value === 'out-of-stock' ? 'Out of stock' : 'Add to basket')
const shadeName = computed(() => props.product.shades.find(item => item.value === props.shade)?.name ?? '')
const lengthMark = computed(() => /^\d+(?:\.\d+)?$/.test(props.length) ? `${props.length}\u2033` : props.length)
const shadeSummary = computed(() => shadeAvailabilitySummary(
  props.product.shades.length,
  props.product.shades.filter(item => item.available).length,
))
const packGrams = computed(() => gramsPerPack(props.product.packWeight))
const hairGrams = computed(() => {
  const grams = packGrams.value
  return grams === null ? null : combinedGrams(grams, quantity.value)
})
const packLine = computed(() => {
  const packs = quantity.value === 1 ? '1 pack' : `${quantity.value} packs`
  return hairGrams.value === null ? packs : `${packs} · ${hairGrams.value} g`
})
const quantityMax = computed(() => {
  const available = variant.value?.quantityAvailable
  if (available !== null && available !== undefined && available > 0) {
    return Math.min(99, available)
  }
  return 99
})

const shadeOptions = computed(() => props.product.shades.map((shade) => {
  const photograph = shade.shadeHandle ? shadePhotographs.find(item => item.handle === shade.shadeHandle) : undefined
  return {
    value: shade.value,
    label: shade.name,
    available: shade.available,
    handle: photograph?.handle,
  }
}))

const lengthOptions = computed(() => props.product.lengths.map(length => ({
  value: length.value,
  label: length.label,
  mark: /^\d+(?:\.\d+)?$/.test(length.value) ? `${length.value}\u2033` : length.label,
  available: props.product.variants.some(item => item.shade === props.shade && item.length === length.value && item.available),
})))

watch(variant, (next) => {
  const available = next?.quantityAvailable
  if (available !== null && available !== undefined && available > 0 && quantity.value > available) {
    quantity.value = available
  }
})

function setQuantity(value: number) {
  if (!purchasable.value || !Number.isInteger(value)) {
    return
  }
  quantity.value = Math.min(quantityMax.value, Math.max(1, value))
}

function onQuantityInput(event: Event) {
  const target = event.target
  if (!(target instanceof HTMLInputElement)) {
    return
  }
  const parsed = Number(target.value)
  if (!Number.isInteger(parsed)) {
    target.value = String(quantity.value)
    return
  }
  setQuantity(parsed)
  target.value = String(quantity.value)
}

function viewportFrame() {
  const viewport = window.visualViewport
  return {
    height: viewport?.height ?? window.innerHeight,
    offset: viewport?.offsetTop ?? 0,
  }
}

function syncSticky() {
  const frame = viewportFrame()
  const button = action.value?.getBoundingClientRect()
  const footer = document.getElementById('site-footer')?.getBoundingClientRect()
  const navigation = document.getElementById('mobile-navigation')
  sticky.value = stickyPurchaseVisible({
    narrow: Boolean(media?.matches),
    buttonTop: button ? button.top - frame.offset : null,
    buttonBottom: button ? button.bottom - frame.offset : null,
    footerTop: footer ? footer.top - frame.offset : null,
    viewportHeight: frame.height,
    lightboxOpen: document.querySelector('dialog.ikona-product-lightbox[open]') instanceof HTMLDialogElement,
    navigationOpen: navigation instanceof HTMLElement && window.getComputedStyle(navigation).display !== 'none',
    drawerOpen: document.querySelector('dialog.ikona-basket-drawer[open]') instanceof HTMLDialogElement,
  })
}

function add() {
  if (!canAdd.value) {
    return
  }
  emit('add', quantity.value)
}

function onMediaChange() {
  syncSticky()
}

onMounted(() => {
  ready.value = true
  media = window.matchMedia('(max-width: 63.99rem)')
  syncSticky()
  window.addEventListener('scroll', syncSticky, { passive: true })
  window.addEventListener('resize', syncSticky)
  window.visualViewport?.addEventListener('resize', syncSticky)
  window.visualViewport?.addEventListener('scroll', syncSticky)
  media.addEventListener('change', onMediaChange)
  overlayObserver = new MutationObserver(syncSticky)
  for (const node of [document.querySelector('dialog.ikona-product-lightbox'), document.getElementById('mobile-navigation'), document.querySelector('dialog.ikona-basket-drawer')]) {
    if (node) {
      overlayObserver.observe(node, { attributes: true, attributeFilter: ['open', 'style', 'class'] })
    }
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', syncSticky)
  window.removeEventListener('resize', syncSticky)
  window.visualViewport?.removeEventListener('resize', syncSticky)
  window.visualViewport?.removeEventListener('scroll', syncSticky)
  media?.removeEventListener('change', onMediaChange)
  overlayObserver?.disconnect()
})
</script>

<template>
  <div class="ikona-product-purchase" :data-product-ready="ready ? 'true' : 'false'" :data-sticky="sticky ? 'true' : 'false'">
    <div class="ikona-product-heading">
      <h1 class="ikona-h1 text-espresso">{{ product.title }}</h1>
      <p v-if="description" class="ikona-body text-ink-soft">{{ description }}</p>
      <div class="ikona-product-price-block">
        <p v-if="merchandisePrice" class="ikona-price ikona-product-price text-espresso">{{ merchandisePrice }}</p>
        <p v-else class="ikona-price ikona-product-price text-espresso">Price unavailable</p>
        <p v-if="quantity > 1 && unitPrice" class="ikona-small text-espresso">{{ unitPrice }} per pack</p>
        <p v-if="product.taxesIncluded && merchandisePrice" class="ikona-caption text-ink-soft">Including VAT</p>
        <IkonaStock :status="stock" />
      </div>
    </div>

    <fieldset v-if="shadeOptions.length > 0" class="ikona-product-choice">
      <legend class="ikona-label text-espresso">Shade: {{ shadeName }}</legend>
      <div class="ikona-product-shades">
        <label
          v-for="option in shadeOptions"
          :key="option.value"
          class="ikona-product-swatch"
          :data-selected="shade === option.value"
        >
          <input
            type="radio"
            :name="shadeGroup"
            :value="option.value"
            :checked="shade === option.value"
            :aria-label="option.available ? option.label : `${option.label}, currently unavailable`"
            @change="emit('update:shade', option.value)"
          >
          <span class="ikona-shade-preview" :data-available="option.available ? 'true' : 'false'" aria-hidden="true">
            <IkonaShadeImage
              v-if="option.handle"
              :handle="option.handle"
              alt=""
              class="aspect-[3/4] w-full object-cover"
              sizes="3rem"
            />
            <span v-else class="block aspect-[3/4] bg-stone" />
          </span>
        </label>
      </div>
      <p v-if="shadeSummary" class="ikona-small text-ink-soft">{{ shadeSummary }}</p>
      <p v-if="shadeOptions.some(option => option.handle)" class="ikona-caption text-ink-soft">
        Provisional shade photographs. Not a commercial colour reference.
      </p>
      <a v-if="developmentGuides" class="ikona-text-link ikona-product-assist" href="/shade-match">Shade matching</a>
      <button v-else type="button" class="ikona-text-link ikona-product-assist" @click="shadeGuide = true">Shade matching</button>
    </fieldset>

    <fieldset v-if="lengthOptions.length > 0" class="ikona-product-choice">
      <legend class="ikona-label text-espresso">Length: {{ lengthMark }}</legend>
      <div class="ikona-product-lengths">
        <label
          v-for="option in lengthOptions"
          :key="option.value"
          class="ikona-product-length"
          :data-selected="length === option.value"
          :data-available="option.available ? 'true' : 'false'"
        >
          <input
            type="radio"
            :name="lengthGroup"
            :value="option.value"
            :checked="length === option.value"
            :aria-label="option.available ? option.label : `${option.label}, sold out`"
            @change="emit('update:length', option.value)"
          >
          <span aria-hidden="true">{{ option.mark }}</span>
          <span v-if="!option.available" class="ikona-product-length-note" aria-hidden="true">Sold out</span>
        </label>
      </div>
      <a v-if="developmentGuides" class="ikona-text-link ikona-product-assist" href="/length-guide">Length guide</a>
      <button v-else type="button" class="ikona-text-link ikona-product-assist" @click="lengthGuide = true">Length guide</button>
    </fieldset>

    <div class="ikona-product-quantity">
      <div>
        <label class="ikona-label text-espresso" :for="quantityId">Quantity</label>
        <p class="ikona-small text-espresso">{{ packLine }}</p>
      </div>
      <div class="ikona-product-stepper">
        <button type="button" aria-label="Decrease quantity" :disabled="!purchasable || quantity <= 1" @click="setQuantity(quantity - 1)">
          <span aria-hidden="true">−</span>
        </button>
        <input
          :id="quantityId"
          :value="quantity"
          inputmode="numeric"
          autocomplete="off"
          :min="1"
          :max="quantityMax"
          :disabled="!purchasable"
          type="text"
          @change="onQuantityInput"
        >
        <button type="button" aria-label="Increase quantity" :disabled="!purchasable || quantity >= quantityMax" @click="setQuantity(quantity + 1)">
          <span aria-hidden="true">+</span>
        </button>
      </div>
    </div>

    <div ref="action">
      <IkonaButton class="ikona-product-buy" full-width :disabled="!canAdd" :loading="busy" @click="add">{{ buttonLabel }}</IkonaButton>
    </div>
    <IkonaNotice v-if="notice" :tone="notice.tone">{{ notice.text }}</IkonaNotice>
    <p v-if="product.incomplete" class="ikona-small text-ink-soft">The full variant list was not returned.</p>

    <div v-if="sticky" class="ikona-product-sticky">
      <div class="min-w-0">
        <p class="ikona-small truncate text-espresso">
          {{ shadeName }}<span v-if="lengthMark"> · {{ lengthMark }}</span>
        </p>
        <p v-if="merchandisePrice" class="ikona-small text-espresso">
          {{ quantity === 1 ? '1 pack' : `${quantity} packs` }} · {{ merchandisePrice }}
        </p>
      </div>
      <IkonaButton class="ikona-product-buy" :disabled="!canAdd" :loading="busy" @click="add">{{ buttonLabel }}</IkonaButton>
    </div>

    <IkonaDialog :open="shadeGuide" title="Shade matching is not published yet" @close="shadeGuide = false">
      <p>Shade matching does not open a further page.</p>
    </IkonaDialog>
    <IkonaDialog :open="lengthGuide" title="Length guide is not published yet" @close="lengthGuide = false">
      <p>Length guide does not open a further page.</p>
    </IkonaDialog>
  </div>
</template>
