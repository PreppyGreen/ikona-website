<script setup lang="ts">
import { professionalsPage } from '#shared/content/professionals'
import { editorialFrame } from '../../components/editorial/frames'

const requestUrl = useRequestURL()
const salon = editorialFrame('salon')

useSeoMeta({
  title: 'For professionals who expect more | IKONA Hair',
  description: 'Apply for IKONA Professional Access. Approved professionals receive 10% off the collection. Retail shopping stays available during review.',
  robots: 'noindex, nofollow',
})

useHead(() => ({
  link: [{ rel: 'canonical', href: `${requestUrl.origin}/professionals` }],
}))
</script>

<template>
  <article class="editorial-page bg-ivory text-espresso">
    <header class="editorial-header ikona-container">
      <div class="ikona-reading">
        <IkonaSectionHeading
          :level="1"
          :eyebrow="professionalsPage.eyebrow"
          :title="professionalsPage.title"
          :intro="professionalsPage.intro"
        />
        <div class="editorial-header-actions mt-6">
          <IkonaButton href="/professionals/apply">{{ professionalsPage.applyAction }}</IkonaButton>
          <IkonaTextLink href="/account/login">{{ professionalsPage.signInAction }}</IkonaTextLink>
        </div>
      </div>
    </header>
    <div class="ikona-container">
      <img
        class="editorial-hero-landscape w-full object-cover"
        :src="salon.src"
        :alt="salon.alt"
        :width="salon.width"
        :height="salon.height"
        decoding="async"
      >
    </div>
    <div class="editorial-body ikona-container">
      <EditorialProfessionalBenefit
        :heading="professionalsPage.benefitHeading"
        :body="professionalsPage.benefitBody"
        :action="professionalsPage.applyAction"
        href="/professionals/apply"
        :secondary="professionalsPage.signInAction"
        secondary-href="/account/login"
      />
      <div class="editorial-measure-block mt-14">
        <h2 class="ikona-h2 text-espresso">{{ professionalsPage.creativityTitle }}</h2>
        <p class="ikona-body mt-4 text-espresso">{{ professionalsPage.creativityBody }}</p>
      </div>
      <div class="editorial-measure-block mt-14">
        <h2 class="ikona-h2 text-espresso">{{ professionalsPage.processTitle }}</h2>
      </div>
      <EditorialProcessSteps :steps="[...professionalsPage.steps]" />
      <EditorialCallToAction
        class="mt-14"
        :heading="professionalsPage.processTitle"
        :body="professionalsPage.closing"
        :primary-label="professionalsPage.applyAction"
        primary-href="/professionals/apply"
        :secondary-label="professionalsPage.shopAction"
        secondary-href="/shop"
      />
    </div>
  </article>
</template>
