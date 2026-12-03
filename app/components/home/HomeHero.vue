<script setup lang="ts">
import { homepage } from '#shared/content/homepage'
import { homePhotographs } from './photography'

useHead({
  link: [
    {
      rel: 'preload',
      as: 'image',
      type: 'image/webp',
      href: homePhotographs.hero.desktop.webp,
      media: '(min-width: 64rem)',
      fetchpriority: 'high',
    },
    {
      rel: 'preload',
      as: 'image',
      type: 'image/webp',
      href: homePhotographs.hero.mobile.webp,
      media: '(max-width: 63.99rem)',
      fetchpriority: 'high',
    },
  ],
})
</script>

<template>
  <section class="bg-burgundy text-ivory" aria-labelledby="hero-heading">
    <div class="ikona-hero-layout mx-auto grid max-w-[90rem] lg:grid-cols-2">
      <div class="ikona-hero-copy flex flex-col justify-center px-5 py-10 md:px-8 lg:px-14 lg:py-20">
        <p class="ikona-eyebrow text-champagne">{{ homepage.heroEyebrow }}</p>
        <IkonaHeroHeading id="hero-heading" tag="h1" class="mt-4" />
        <p class="ikona-hero-intro mt-5 max-w-[34rem] text-ivory">{{ homepage.heroIntro }}</p>
        <div class="mt-8 flex flex-col gap-3 md:flex-row">
          <IkonaButton class="max-md:w-full" variant="champagne" href="/#collections">
            {{ homepage.shopAction }}
          </IkonaButton>
          <IkonaButton class="max-md:w-full" variant="inverse" href="/professionals">
            {{ homepage.professionalAction }}
          </IkonaButton>
        </div>
      </div>
      <div class="ikona-hero-media">
        <picture class="lg:absolute lg:inset-0">
          <source type="image/webp" media="(min-width: 64rem)" :srcset="homePhotographs.hero.desktop.webp">
          <source media="(min-width: 64rem)" :srcset="homePhotographs.hero.desktop.src">
          <source type="image/webp" :srcset="homePhotographs.hero.mobile.webp">
          <img
            :src="homePhotographs.hero.mobile.src"
            :alt="homePhotographs.hero.alt"
            :width="homePhotographs.hero.mobile.width"
            :height="homePhotographs.hero.mobile.height"
            class="aspect-[3/4] w-full object-cover object-[center_18%] md:aspect-[3/2] lg:aspect-auto lg:h-full lg:object-left"
            fetchpriority="high"
            decoding="async"
          >
        </picture>
      </div>
    </div>
  </section>
</template>
