<script setup lang="ts">
import { isProductHandle, productDescriptions, productPages, productPhotographs } from '#shared/content/shop'
import { shadePhotographs } from '#shared/content/shade-photography'
import { selectRetailVariant, type RetailProductDetail } from '#shared/shopify/retail-product'
import { canonicalHref, canonicalOrigin } from '#shared/seo/indexing'
import { homePhotographs } from '../../components/home/photography'

const route = useRoute()
const router = useRouter()
const siteUrl = useRuntimeConfig().public.siteUrl
const requestFetch = useRequestFetch()
const handle = computed(() => String(route.params.handle))

if (!isProductHandle(handle.value)) {
  throw createError({ statusCode: 404, statusMessage: 'Not found' })
}

const product = useAsyncData(
  () => `retail-product:${handle.value}`,
  () => requestFetch<RetailProductDetail>(`/catalogue/products/${handle.value}`),
  { watch: [handle] },
)
const { data, error, status } = product
const page = computed(() => isProductHandle(handle.value) ? productPages[handle.value] : null)
const title = computed(() => data.value?.title || 'Product')
const description = computed((): string | null => {
  if (data.value?.description) {
    return data.value.description
  }
  if (!isProductHandle(handle.value)) {
    return null
  }
  return productDescriptions[handle.value] ?? null
})
const canonical = computed(() => canonicalHref(siteUrl, `/products/${handle.value}`))
const shade = ref('')
const length = ref('')
const frame = ref('product')
const busy = ref(false)
const notice = ref<{ tone: 'success' | 'error' | 'warning', text: string } | null>(null)

const selected = computed(() => {
  if (!data.value || !shade.value || !length.value) {
    return null
  }
  return data.value.variants.find(variant => variant.shade === shade.value && variant.length === length.value) ?? null
})

const frames = computed(() => {
  const items: {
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
  }[] = []
  const key = isProductHandle(handle.value) ? productPhotographs[handle.value] : null
  const photograph = key ? homePhotographs.collections[key] : null
  if (photograph) {
    items.push({
      id: 'product',
      src: photograph.src,
      webp: photograph.webp,
      sizes: '(min-width: 64rem) 46rem, (min-width: 48rem) 27.2rem, calc(100vw - 2.5rem)',
      alt: photograph.alt,
      width: photograph.width,
      height: photograph.height,
      fit: 'cover',
      caption: 'Style inspiration',
    })
  }
  const selectedShade = data.value?.shades.find(item => item.value === shade.value)
  const shadePhoto = selectedShade?.shadeHandle ? shadePhotographs.find(item => item.handle === selectedShade.shadeHandle) : null
  if (shadePhoto) {
    items.push({
      id: 'shade',
      src: shadePhoto.src,
      srcset: shadePhoto.srcset,
      sizes: '24rem',
      alt: shadePhoto.alt,
      width: shadePhoto.width,
      height: shadePhoto.height,
      fit: 'contain',
      caption: selectedShade?.name ? `${selectedShade.name} · Shade detail` : 'Shade detail',
    })
  }
  return items
})

function queryValue(name: 'shade' | 'length') {
  const value = route.query[name]
  return typeof value === 'string' ? value : null
}

function applySelection(detail: RetailProductDetail | null) {
  if (!detail) {
    return
  }
  const next = selectRetailVariant(detail, { shade: queryValue('shade'), length: queryValue('length') })
  if (!next) {
    return
  }
  shade.value = next.shade
  length.value = next.length
}

useSeoMeta({
  title: () => title.value,
  description: () => description.value || title.value,
  robots: 'noindex, nofollow, noarchive',
})

useHead(() => {
  const offer = selected.value?.price
    ? {
        '@type': 'Offer',
        priceCurrency: 'GBP',
        price: selected.value.price,
        availability: selected.value.available ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        url: canonical.value ?? undefined,
      }
    : null
  const photograph = frames.value[0]?.src
  return {
    link: canonical.value ? [{ rel: 'canonical', href: canonical.value }] : [],
    script: [
      {
        type: 'application/ld+json',
        innerHTML: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: title.value,
          description: description.value || undefined,
          image: photograph && canonicalOrigin(siteUrl) ? new URL(photograph, canonicalOrigin(siteUrl) ?? undefined).href : undefined,
          brand: { '@type': 'Brand', name: 'IKONA Hair' },
          offers: offer || undefined,
        }),
      },
    ],
  }
})

await product

function failureStatus(value: unknown) {
  if (value && typeof value === 'object' && 'statusCode' in value) {
    return Number((value as { statusCode?: number }).statusCode)
  }
  return 0
}

if (failureStatus(error.value) === 404) {
  throw createError({ statusCode: 404, statusMessage: 'Not found' })
}

watch(data, detail => applySelection(detail ?? null), { immediate: true })
watch(() => [route.query.shade, route.query.length], () => applySelection(data.value ?? null))
watch(handle, (value) => {
  if (!isProductHandle(value)) {
    showError(createError({ statusCode: 404, statusMessage: 'Not found' }))
  }
})

function writeQuery() {
  const currentShade = queryValue('shade') ?? ''
  const currentLength = queryValue('length') ?? ''
  if (currentShade === shade.value && currentLength === length.value) {
    return
  }
  void router.replace({ path: route.path, query: { shade: shade.value, length: length.value } })
}

function chooseShade(value: string) {
  shade.value = value
  if (data.value && !data.value.variants.some(variant => variant.shade === value && variant.length === length.value)) {
    const next = selectRetailVariant(data.value, { shade: value })
    if (next) {
      length.value = next.length
    }
  }
  writeQuery()
}

function chooseLength(value: string) {
  length.value = value
  writeQuery()
}

const basketState = useBasket()

async function addToBasket(quantity: number) {
  if (!data.value || busy.value || basketState.busy.value) {
    return
  }
  busy.value = true
  notice.value = null
  const result = await basketState.addProduct({
    handle: handle.value,
    shade: shade.value,
    length: length.value,
    quantity,
  })
  busy.value = false
  if (!result.ok && result.message) {
    notice.value = { tone: 'error', text: result.message }
  }
  else if (result.ok && result.adjustment) {
    notice.value = { tone: 'warning', text: result.adjustment }
  }
}
</script>

<template>
  <article class="bg-ivory text-espresso">
    <div class="ikona-container ikona-product-page">
      <ShopBreadcrumbs
        :current="title"
        :trail="page ? [{ name: page.collectionTitle, href: `/collections/${page.collection}` }] : []"
      />
      <IkonaNotice v-if="error" class="mt-8" tone="error">
        The product could not be loaded. This is a temporary problem, not an empty page.
      </IkonaNotice>
      <div v-else-if="status === 'pending'" class="mt-10" aria-hidden="true">
        <IkonaSkeleton class="aspect-[4/5] max-w-xl bg-stone" />
      </div>
      <template v-else-if="data">
        <div class="ikona-product">
          <ProductGallery v-model="frame" :frames="frames" />
          <ProductPurchase
            :product="data"
            :shade="shade"
            :length="length"
            :description="description"
            :busy="busy"
            :notice="notice"
            @update:shade="chooseShade"
            @update:length="chooseLength"
            @add="addToBasket"
          />
        </div>
        <IkonaAccordion v-if="data.sections.length > 0" class="ikona-product-details" :items="data.sections" />
      </template>
    </div>
  </article>
</template>
