<script setup lang="ts">
import { shopMethods, shopPage } from '#shared/content/shop'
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
      <ul class="mt-12 flex flex-col gap-12 md:gap-14 lg:gap-16">
        <li v-for="(method, index) in shopMethods" :key="method.handle" class="grid items-center gap-5 md:grid-cols-2 md:gap-10 lg:gap-16">
          <a
            :href="`/collections/${method.handle}`"
            class="ikona-shop-method-photo"
            :class="index % 2 === 1 ? 'ikona-shop-method-photo-end md:order-2' : ''"
            :aria-label="method.action"
          >
            <img
              :src="homePhotographs.collections[method.image].src"
              :alt="homePhotographs.collections[method.image].alt"
              :width="homePhotographs.collections[method.image].width"
              :height="homePhotographs.collections[method.image].height"
              loading="lazy"
              decoding="async"
            >
          </a>
          <div>
            <h2 class="ikona-h1 text-espresso">{{ method.title }}</h2>
            <p class="ikona-intro mt-3 text-espresso">{{ method.intro }}</p>
            <div class="mt-4">
              <IkonaTextLink :href="`/collections/${method.handle}`">{{ method.action }}</IkonaTextLink>
            </div>
          </div>
        </li>
      </ul>
    </div>
  </article>
</template>
