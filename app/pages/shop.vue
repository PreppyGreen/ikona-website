<script setup lang="ts">
import { shopClosing, shopGuides, shopMethods, shopPage } from '#shared/content/shop'
import { shadePhotographs } from '#shared/content/shade-photography'
import lengthPhotograph from '../../config/catalogue/imagery/hair-extensions-collection.jpg'
import lengthPhotographWebp from '../../config/catalogue/imagery/hair-extensions-collection.webp'
import { homePhotographs } from '../components/home/photography'

const requestUrl = useRequestURL()
const canonical = computed(() => `${requestUrl.origin}/shop`)

useSeoMeta({
  title: 'Shop',
  description: shopPage.intro,
  robots: 'noindex, nofollow',
})

useHead(() => ({
  link: [{ rel: 'canonical', href: canonical.value }],
}))
</script>

<template>
  <article class="bg-ivory text-espresso">
    <div class="ikona-container py-12 lg:py-24">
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
      <ul class="mt-12 flex flex-col gap-12 md:gap-14 lg:gap-16">
        <li v-for="(method, index) in shopMethods" :key="method.handle" class="grid items-center gap-5 md:grid-cols-2 md:gap-10 lg:gap-16">
          <a
            :href="`/collections/${method.handle}`"
            class="ikona-shop-method-photo"
            :class="index % 2 === 1 ? 'ikona-shop-method-photo-end md:order-2' : ''"
            :aria-label="method.action"
          >
            <IkonaPhotograph
              :src="homePhotographs.collections[method.image].src"
              :webp="homePhotographs.collections[method.image].webp"
              :alt="homePhotographs.collections[method.image].alt"
              :width="homePhotographs.collections[method.image].width"
              :height="homePhotographs.collections[method.image].height"
              loading="lazy"
            /></a>
          <div>
            <h2 class="ikona-h1 text-espresso">{{ method.title }}</h2>
            <p class="ikona-intro mt-3 text-espresso">{{ method.intro }}</p>
            <div class="mt-4">
              <IkonaTextLink :href="`/collections/${method.handle}`">{{ method.action }}</IkonaTextLink>
            </div>
          </div>
        </li>
      </ul>
      <section class="editorial-benefit bg-burgundy text-champagne" aria-labelledby="shop-choice-heading">
        <h2 id="shop-choice-heading" class="editorial-benefit-figure">{{ shopClosing.heading }}</h2>
        <p class="ikona-body mt-4">{{ shopClosing.body }}</p>
        <div class="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <IkonaButton variant="champagne" :href="shopClosing.methodsHref">{{ shopClosing.methodsLabel }}</IkonaButton>
          <IkonaTextLink :href="shopClosing.shadeHref">{{ shopClosing.shadeLabel }}</IkonaTextLink>
          <IkonaTextLink :href="shopClosing.careHref">{{ shopClosing.careLabel }}</IkonaTextLink>
        </div>
      </section>
    </div>
  </article>
</template>
