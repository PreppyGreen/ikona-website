<script setup lang="ts">
import { collectionPages, compareProductDisplayOrder, isCollectionHandle, productDescriptions, productPhotographs } from '#shared/content/shop'
import type { RetailCollection, RetailProduct } from '#shared/shopify/retail-catalogue'
import { canonicalHref } from '#shared/seo/indexing'
import { homePhotographs } from '../../components/home/photography'

const route = useRoute()
const requestFetch = useRequestFetch()
const handle = computed(() => String(route.params.handle))

if (!isCollectionHandle(handle.value)) {
  throw createError({ statusCode: 404, statusMessage: 'Not found' })
}

const page = computed(() => isCollectionHandle(handle.value) ? collectionPages[handle.value] : null)
const collection = useAsyncData(
  () => `retail-collection:${handle.value}`,
  () => requestFetch<RetailCollection>(`/catalogue/collections/${handle.value}`),
  { watch: [handle] },
)
const { data, error, status } = collection
const title = computed(() => page.value?.title || data.value?.title || 'Collection')
const intro = computed(() => page.value?.intro || data.value?.description || '')
const products = computed(() => [...(data.value?.products ?? [])].sort((left, right) => compareProductDisplayOrder(left.handle, right.handle)))
const presentation = computed(() => page.value?.presentation === 'grid' || products.value.length !== 1 ? 'grid' : 'feature')
const featured = computed(() => products.value[0] ?? null)
const siteUrl = useRuntimeConfig().public.siteUrl
const canonical = computed(() => canonicalHref(siteUrl, `/collections/${handle.value}`))

useSeoMeta({
  title: () => title.value,
  description: () => intro.value,
  robots: 'noindex, nofollow, noarchive',
})

useHead(() => ({
  link: canonical.value ? [{ rel: 'canonical', href: canonical.value }] : [],
}))

await collection

function failureStatus(value: unknown) {
  if (value && typeof value === 'object' && 'statusCode' in value) {
    return Number((value as { statusCode?: number }).statusCode)
  }
  return 0
}

if (failureStatus(error.value) === 404) {
  throw createError({ statusCode: 404, statusMessage: 'Not found' })
}

function descriptionFor(product: RetailProduct) {
  const text = product.description ?? productDescriptions[product.handle] ?? null
  return text && text !== intro.value ? text : null
}

function photographFor(product: RetailProduct) {
  const key = productPhotographs[product.handle]
  return key ? homePhotographs.collections[key] : null
}
</script>

<template>
  <article class="bg-ivory text-espresso">
    <div class="ikona-container py-12 lg:py-24">
      <ShopBreadcrumbs :current="title" />
      <IkonaSectionHeading
        class="mt-6"
        :level="1"
        eyebrow="Shop"
        :title="title"
        :intro="intro"
      />
      <IkonaNotice v-if="error" class="mt-8" tone="error">
        The collection could not be loaded. This is a temporary problem, not an empty collection.
      </IkonaNotice>
      <div v-else-if="status === 'pending'" class="mt-10" aria-hidden="true">
        <IkonaSkeleton class="aspect-[4/5] max-w-xl bg-stone" />
      </div>
      <p v-else-if="products.length === 0" class="ikona-body mt-10 max-w-xl text-ink-soft">
        This collection has no products yet.
      </p>
      <template v-else>
        <IkonaNotice v-if="data?.incomplete" class="mt-8" tone="warning">
          The collection list was incomplete.
        </IkonaNotice>
        <div v-if="presentation === 'feature' && featured" class="ikona-shop-feature mt-10">
          <div class="ikona-shop-feature-media">
            <IkonaPhotograph
              v-if="photographFor(featured)"
              :src="photographFor(featured)!.src"
              :webp="photographFor(featured)!.webp"
              :alt="photographFor(featured)!.alt"
              :width="photographFor(featured)!.width"
              :height="photographFor(featured)!.height"
              class="ikona-shop-feature-photo"
              fetchpriority="high"
            />
            <p v-else class="ikona-caption ikona-shop-feature-photo flex items-end bg-stone p-4 text-espresso">Photograph to be supplied</p>
          </div>
          <div>
            <h2 class="ikona-h2 text-espresso">{{ featured.title }}</h2>
            <ShopProductFacts :product="featured" :description="descriptionFor(featured)" />
          </div>
        </div>
        <ul v-else class="ikona-shop-grid">
          <li v-for="(product, index) in products" :key="product.handle">
            <ShopProductCard :product="product" :priority="index === 0" />
          </li>
        </ul>
      </template>
    </div>
  </article>
</template>
