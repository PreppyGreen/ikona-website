<script setup lang="ts">
import { homepage } from '#shared/content/homepage'
import { homePhotographs } from './photography'

</script>

<template>
  <section id="professional" class="ikona-professional bg-burgundy text-ivory" aria-labelledby="professional-heading">
    <div class="grid lg:grid-cols-2">
      <div class="ikona-professional-copy flex flex-col justify-center px-5 py-8 md:px-8 lg:py-24">
        <IkonaSectionHeading
          id="professional-heading"
          inverse
          :eyebrow="homepage.professionalEyebrow"
          :title="homepage.professionalTitle"
          :intro="homepage.professionalIntro"
        />
        <div class="mt-6 lg:mt-8">
          <IkonaButton class="max-md:w-full" variant="champagne" href="/professionals">
            {{ homepage.applyAction }}
          </IkonaButton>
        </div>
      </div>
      <div class="ikona-professional-media">
        <IkonaPhotograph
          :src="homePhotographs.salon.src"
          :webp="homePhotographs.salon.webp"
          :alt="homePhotographs.salon.alt"
          :width="homePhotographs.salon.width"
          :height="homePhotographs.salon.height"
          class="aspect-[16/9] w-full object-cover md:aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[32rem]"
          loading="lazy"
        />
      </div>
    </div>
  </section>
</template>
