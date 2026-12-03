<script setup lang="ts">
import cormorant500 from '~/assets/fonts/cormorant-garamond-latin-500.woff2?url'
import montserrat300 from '~/assets/fonts/montserrat-latin-300.woff2?url'
import montserrat300Italic from '~/assets/fonts/montserrat-latin-300-italic.woff2?url'
import montserrat400 from '~/assets/fonts/montserrat-latin-400.woff2?url'
import montserrat500 from '~/assets/fonts/montserrat-latin-500.woff2?url'

const firstScreenFonts = [
  montserrat300,
  montserrat300Italic,
  montserrat400,
  montserrat500,
  cormorant500,
]

useHead({
  link: firstScreenFonts.map(href => ({
    rel: 'preload',
    as: 'font',
    type: 'font/woff2',
    crossorigin: 'anonymous',
    href,
  })),
})
</script>

<template>
  <NuxtLoadingIndicator color="#400d18" :height="2" :throttle="0" :hide-delay="200" />
  <NuxtRouteAnnouncer />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
