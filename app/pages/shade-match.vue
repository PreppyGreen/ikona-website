<script setup lang="ts">
import { shadePhotographs } from '#shared/content/shade-photography'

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
  robots: 'noindex, nofollow',
})
</script>

<template>
  <article class="editorial-page bg-ivory text-espresso">
    <header class="editorial-header ikona-container">
      <div class="ikona-reading mx-auto">
        <nav class="ikona-breadcrumbs" aria-label="Breadcrumb">
          <ol>
            <li><a href="/">Home</a><span aria-hidden="true"> / </span></li>
            <li><span aria-current="page">Shade match</span></li>
          </ol>
        </nav>
        <IkonaSectionHeading
          class="mt-5 max-w-3xl"
          :level="1"
          eyebrow="Shade"
          title="Shade match"
          intro="These are the development photographs used across the site. The shade you can buy is the one shown on the product page. The photographs are not a verified colour reference, and this page does not produce a match."
        />
      </div>
    </header>
    <div class="editorial-body ikona-container">
      <ul class="mx-auto grid max-w-5xl grid-cols-2 gap-3 min-[24rem]:grid-cols-3 lg:grid-cols-6 lg:gap-4">
        <li v-for="shade in shadePhotographs" :key="shade.handle">
          <IkonaShadeImage class="aspect-[3/4] object-cover lg:aspect-[2/3]" :handle="shade.handle" />
          <p class="ikona-shade-name mt-2">{{ shade.name }}</p>
        </li>
      </ul>
      <div class="ikona-reading mx-auto mt-10 flex flex-col gap-4">
        <IkonaTextLink href="/colour-guide">Read the colour guide</IkonaTextLink>
        <IkonaTextLink href="/journal/finding-your-shade">Read about finding a shade</IkonaTextLink>
        <IkonaTextLink href="/shop">Shop the collection</IkonaTextLink>
      </div>
    </div>
  </article>
</template>
