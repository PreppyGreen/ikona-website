<script setup lang="ts">
import { professionalsPage } from '#shared/content/professionals'
import { canonicalHref } from '#shared/seo/indexing'
import fitting from '../../../config/professionals/imagery/professionals-fitting.jpg'
import fittingWebp from '../../../config/professionals/imagery/professionals-fitting.webp'
import signature from '../../../config/professionals/imagery/professionals-signature.jpg'
import signatureWebp from '../../../config/professionals/imagery/professionals-signature.webp'

const siteUrl = useRuntimeConfig().public.siteUrl
const canonical = computed(() => canonicalHref(siteUrl, '/professionals'))
const fittingPhotograph = {
  src: fitting,
  webp: fittingWebp,
  width: 1024,
  height: 682,
  alt: 'A stylist fitting hair extensions at the crown.',
}
const signaturePhotograph = {
  src: signature,
  webp: signatureWebp,
  width: 1024,
  height: 1024,
  alt: 'Hair extensions in several shades, hanging from a rail and laid on a stone surface.',
}

useSeoMeta({
  title: 'For professionals who expect more | IKONA Hair',
  description: 'Apply for IKONA Professional Access. Approved professionals receive 10% off the collection. Retail shopping stays available during review.',
  robots: 'noindex, nofollow, noarchive',
})

useHead(() => ({
  link: canonical.value ? [{ rel: 'canonical', href: canonical.value }] : [],
}))
</script>

<template>
  <article class="professionals-page editorial-page bg-ivory text-espresso">
    <header class="professionals-hero">
      <div class="professionals-hero-copy">
        <IkonaSectionHeading
          :level="1"
          :eyebrow="professionalsPage.eyebrow"
          :title="professionalsPage.title"
          :intro="professionalsPage.intro"
        />
        <div class="professionals-actions">
          <IkonaButton class="max-md:w-full" href="/professionals/apply">{{ professionalsPage.applyAction }}</IkonaButton>
          <p class="professionals-signin">
            <IkonaTextLink href="/account/login">{{ professionalsPage.signInAction }}</IkonaTextLink>
          </p>
        </div>
      </div>
      <div class="professionals-hero-media">
        <IkonaPhotograph
          class="professionals-hero-photo"
          :src="fittingPhotograph.src"
          :webp="fittingPhotograph.webp"
          :alt="fittingPhotograph.alt"
          :width="fittingPhotograph.width"
          :height="fittingPhotograph.height"
          fetchpriority="high"
        />
      </div>
    </header>

    <section class="professionals-advantage bg-burgundy text-champagne" aria-labelledby="professionals-advantage-heading">
      <div class="ikona-container">
        <h2 id="professionals-advantage-heading" class="ikona-h2">{{ professionalsPage.advantageTitle }}</h2>
        <ul class="professionals-advantage-list">
          <li v-for="item in professionalsPage.advantages" :key="item.title">
            <span class="professionals-advantage-icon">
              <IkonaIcon :name="item.icon" />
            </span>
            <h3 class="ikona-h4">{{ item.title }}</h3>
            <p class="ikona-body mt-2 text-ivory">{{ item.body }}</p>
          </li>
        </ul>
      </div>
    </section>

    <section class="professionals-signature" aria-labelledby="professionals-signature-heading">
      <div class="ikona-container">
        <div class="professionals-signature-grid">
          <div class="professionals-signature-media">
            <IkonaPhotograph
              class="professionals-signature-photo"
              :src="signaturePhotograph.src"
              :webp="signaturePhotograph.webp"
              :alt="signaturePhotograph.alt"
              :width="signaturePhotograph.width"
              :height="signaturePhotograph.height"
              loading="lazy"
            />
          </div>
          <div>
            <h2 id="professionals-signature-heading" class="ikona-h2 text-espresso">{{ professionalsPage.creativityTitle }}</h2>
            <p class="ikona-body mt-4 text-espresso">{{ professionalsPage.creativityBody }}</p>
            <p class="mt-6">
              <IkonaTextLink href="/collections/hair-extensions">{{ professionalsPage.collectionAction }}</IkonaTextLink>
            </p>
          </div>
        </div>
      </div>
    </section>

    <section class="professionals-process bg-stone" aria-labelledby="professionals-process-heading">
      <div class="ikona-container">
        <h2 id="professionals-process-heading" class="ikona-h2 text-center text-burgundy">{{ professionalsPage.processTitle }}</h2>
        <EditorialProcessSteps :steps="[...professionalsPage.steps]" />
      </div>
    </section>

    <section class="professionals-questions" aria-labelledby="professionals-questions-heading">
      <div class="ikona-container">
        <div class="professionals-questions-inner">
          <h2 id="professionals-questions-heading" class="ikona-h2 text-espresso">{{ professionalsPage.questionsTitle }}</h2>
          <IkonaAccordion class="mt-6" :items="[...professionalsPage.questions]" />
        </div>
      </div>
    </section>

    <section class="professionals-close bg-burgundy text-champagne" aria-labelledby="professionals-close-heading">
      <div class="ikona-container">
        <h2 id="professionals-close-heading" class="professionals-close-title">{{ professionalsPage.closingTitle }}</h2>
        <p class="professionals-close-body ikona-body">{{ professionalsPage.closingBody }}</p>
        <div class="professionals-actions">
          <IkonaButton class="max-md:w-full" variant="champagne" href="/professionals/apply">{{ professionalsPage.applyAction }}</IkonaButton>
          <IkonaTextLink href="/account/login">{{ professionalsPage.signInAction }}</IkonaTextLink>
        </div>
      </div>
    </section>
  </article>
</template>
