<script setup lang="ts">
import { professionalsPage } from '#shared/content/professionals'
import { homePhotographs } from '../../components/home/photography'

const requestUrl = useRequestURL()

useSeoMeta({
  title: 'IKONA Professional',
  description: professionalsPage.intro,
  robots: 'noindex, nofollow',
})

useHead(() => ({
  link: [{ rel: 'canonical', href: `${requestUrl.origin}/professionals` }],
}))
</script>

<template>
  <article class="bg-ivory text-espresso">
    <div class="mx-auto grid max-w-[90rem] lg:grid-cols-2">
      <div class="flex flex-col justify-center px-5 py-12 md:px-8 lg:px-14 lg:py-24">
        <IkonaSectionHeading
          :level="1"
          :eyebrow="professionalsPage.eyebrow"
          :title="professionalsPage.title"
          :intro="professionalsPage.intro"
        />
        <h2 class="ikona-h3 mt-10 text-espresso">{{ professionalsPage.benefitsTitle }}</h2>
        <ul class="mt-4 grid list-disc gap-3 ps-5">
          <li v-for="benefit in professionalsPage.benefits" :key="benefit" class="ikona-body text-espresso">{{ benefit }}</li>
        </ul>
        <h2 class="ikona-h3 mt-10 text-espresso">{{ professionalsPage.processTitle }}</h2>
        <ol class="mt-4 grid list-decimal gap-3 ps-5">
          <li v-for="step in professionalsPage.process" :key="step" class="ikona-body text-espresso">{{ step }}</li>
        </ol>
        <div class="mt-8 flex flex-col items-start gap-4">
          <IkonaButton href="/professionals/apply">{{ professionalsPage.applyAction }}</IkonaButton>
          <IkonaTextLink href="/shop">{{ professionalsPage.shopAction }}</IkonaTextLink>
        </div>
      </div>
      <img
        :src="homePhotographs.salon.src"
        :alt="homePhotographs.salon.alt"
        :width="homePhotographs.salon.width"
        :height="homePhotographs.salon.height"
        class="aspect-[16/9] w-full object-cover md:aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[32rem]"
        loading="lazy"
        decoding="async"
      >
    </div>
  </article>
</template>
