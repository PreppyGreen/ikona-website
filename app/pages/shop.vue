<script setup lang="ts">
import { shopClosing, shopGuides, shopMethods, shopPage } from '#shared/content/shop'
import { shadePhotographs } from '#shared/content/shade-photography'
import { canonicalHref } from '#shared/seo/indexing'
import lengthPhotograph from '../../config/catalogue/imagery/hair-extensions-collection.jpg'
import lengthPhotographWebp from '../../config/catalogue/imagery/hair-extensions-collection.webp'
import { homePhotographs } from '../components/home/photography'

const siteUrl = useRuntimeConfig().public.siteUrl
const canonical = computed(() => canonicalHref(siteUrl, '/shop'))

useSeoMeta({
  title: 'Shop',
  description: shopPage.intro,
  robots: 'noindex, nofollow, noarchive',
})

useHead(() => ({
  link: canonical.value ? [{ rel: 'canonical', href: canonical.value }] : [],
}))
</script>

<template>
  <article class="bg-ivory text-espresso">
    <div class="ikona-container pt-12 pb-12 lg:pt-24 lg:pb-16">
      <IkonaSectionHeading
        :level="1"
        :eyebrow="shopPage.eyebrow"
        :title="shopPage.title"
        :intro="shopPage.intro"
      />
      <div class="mt-8">
        <IkonaButton href="/collections/hair-extensions">{{ shopPage.allAction }}</IkonaButton>
      </div>
      <ul class="ikona-shop-guides" aria-label="Guides">
        <li v-for="guide in shopGuides" :key="guide.id">
          <a class="ikona-shop-guide" :href="guide.href">
            <span class="ikona-shop-guide-photo">
              <span v-if="guide.id === 'shade'" class="ikona-shop-guide-spectrum">
                <img
                  v-for="shade in shadePhotographs"
                  :key="shade.handle"
                  :src="shade.swatchSrc"
                  alt=""
                  :width="shade.width"
                  :height="shade.height"
                  decoding="async"
                >
              </span>
              <IkonaPhotograph
                v-else
                class="ikona-shop-guide-image"
                :src="lengthPhotograph"
                :webp="lengthPhotographWebp"
                alt="Development photograph of a weft, nanos and tapes, shown at length. Not a commercial colour reference."
                width="1200"
                height="1500"
              /></span>
            <span class="ikona-shop-guide-copy">
              <h2 class="ikona-h4 text-espresso">{{ guide.title }}</h2>
              <p class="ikona-shop-guide-description">{{ guide.description }}</p>
              <span class="ikona-shop-guide-action">
                {{ guide.action }}
                <span aria-hidden="true">→</span>
              </span>
            </span>
          </a>
        </li>
      </ul>
      <ul class="ikona-shop-methods">
        <li v-for="method in shopMethods" :key="method.handle" class="ikona-shop-method">
          <h2 class="ikona-h2 text-espresso">{{ method.title }}</h2>
          <a class="ikona-shop-method-photo" :href="`/collections/${method.handle}`" :aria-label="method.action">
            <IkonaPhotograph
              :src="homePhotographs.collections[method.image].src"
              :webp="homePhotographs.collections[method.image].webp"
              :alt="homePhotographs.collections[method.image].alt"
              :width="homePhotographs.collections[method.image].width"
              :height="homePhotographs.collections[method.image].height"
              loading="lazy"
            />
          </a>
          <p class="ikona-intro text-espresso">{{ method.intro }}</p>
          <IkonaTextLink :href="`/collections/${method.handle}`">{{ method.action }}</IkonaTextLink>
        </li>
      </ul>
    </div>
    <section class="journal-close bg-burgundy text-champagne" aria-labelledby="shop-choice-heading">
      <div class="ikona-container">
        <h2 id="shop-choice-heading" class="editorial-benefit-figure">{{ shopClosing.heading }}</h2>
        <p class="ikona-body mt-4">{{ shopClosing.body }}</p>
        <div class="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <IkonaButton variant="champagne" :href="shopClosing.methodsHref">{{ shopClosing.methodsLabel }}</IkonaButton>
          <IkonaTextLink :href="shopClosing.shadeHref">{{ shopClosing.shadeLabel }}</IkonaTextLink>
          <IkonaTextLink :href="shopClosing.careHref">{{ shopClosing.careLabel }}</IkonaTextLink>
        </div>
      </div>
    </section>
  </article>
</template>
