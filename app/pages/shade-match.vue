<script setup lang="ts">
import { shadePhotographs } from '#shared/content/shade-photography'

const guidance = [
  {
    href: '/colour-guide',
    label: 'Read the colour guide',
    icon: 'wheel',
  },
  {
    href: '/journal/finding-your-shade',
    label: 'Read about finding a shade',
    icon: 'shade',
  },
] as const

if (!useDevelopmentEditorial()) {
  throw createError({ statusCode: 404, statusMessage: 'Not found' })
}

if (import.meta.server) {
  const event = useRequestEvent()
  if (event) {
    (event.context as { ikonaPreview?: boolean }).ikonaPreview = true
  }
}

useSeoMeta({
  title: 'Shade match | IKONA Hair',
  description: 'Development shade photographs for the IKONA collection. The shade you can buy is shown on the product page.',
  robots: 'noindex, nofollow, noarchive',
})
</script>

<template>
  <article class="editorial-page editorial-aligned bg-ivory text-espresso">
    <header class="editorial-header ikona-container">
      <nav class="ikona-breadcrumbs" aria-label="Breadcrumb">
        <ol>
          <li><a href="/">Home</a><span aria-hidden="true"> / </span></li>
          <li><span aria-current="page">Shade match</span></li>
        </ol>
      </nav>
      <IkonaSectionHeading
        class="mt-5"
        :level="1"
        eyebrow="Shade"
        title="Shade match"
        intro="Beautiful hair begins with a beautiful blend. Discover our six signature shades or let us help you find the colour that feels unmistakably yours."
      />
    </header>
    <div class="editorial-body ikona-container">
      <ul class="grid grid-cols-2 gap-3 min-[24rem]:grid-cols-3 lg:grid-cols-6 lg:gap-4">
        <li v-for="shade in shadePhotographs" :key="shade.handle">
          <IkonaShadeImage class="aspect-[3/4] object-cover lg:aspect-[2/3]" :handle="shade.handle" />
          <p class="ikona-shade-name mt-2">{{ shade.name }}</p>
        </li>
      </ul>
    </div>
    <section class="bg-stone text-espresso" aria-labelledby="shade-guidance-heading">
      <div class="ikona-container py-14 lg:py-20">
        <h2 id="shade-guidance-heading" class="ikona-h2 text-center text-espresso">A little guidance goes a long way.</h2>
        <ul class="mt-10 grid grid-cols-2 gap-4 md:gap-10">
          <li v-for="item in guidance" :key="item.href" class="shade-guidance-card">
            <a class="shade-guidance-media" :href="item.href" :aria-label="item.label">
              <IkonaIcon :name="item.icon" />
            </a>
            <IkonaTextLink class="max-w-full flex-wrap justify-center whitespace-normal text-center" :href="item.href">{{ item.label }}</IkonaTextLink>
          </li>
        </ul>
      </div>
    </section>
    <div class="editorial-body ikona-container text-center">
      <IkonaButton href="/shop">Shop the collection</IkonaButton>
    </div>
  </article>
</template>
