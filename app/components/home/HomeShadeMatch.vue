<script setup lang="ts">
import { homepage } from '#shared/content/homepage'
import { shadePhotographs } from '#shared/content/shade-photography'

const guide = ref(false)
const colourHref = useDevelopmentEditorial() ? '/shade-match' : ''
</script>

<template>
  <section id="shade-match" class="bg-stone" aria-labelledby="shade-heading">
    <div class="ikona-container py-12 lg:py-24">
      <IkonaSectionHeading
        id="shade-heading"
        class="ikona-reading"
        eyebrow="Shade"
        :title="homepage.shadeTitle"
        :intro="homepage.shadeIntro"
      />
      <ul class="mt-8 grid grid-cols-2 gap-3 min-[24rem]:grid-cols-3 lg:grid-cols-6 lg:gap-4">
        <li v-for="shade in shadePhotographs" :key="shade.handle">
          <IkonaShadeImage class="aspect-[3/4] object-cover lg:aspect-[2/3]" :handle="shade.handle" />
          <p class="ikona-shade-name mt-2">{{ shade.name }}</p>
        </li>
      </ul>
      <div class="mt-8 text-center">
        <IkonaButton v-if="colourHref" :href="colourHref">
          {{ homepage.shadeGuideAction }}
          <span aria-hidden="true">→</span>
        </IkonaButton>
        <IkonaButton v-else @click="guide = true">
          {{ homepage.shadeGuideAction }}
          <span aria-hidden="true">→</span>
        </IkonaButton>
      </div>
      <IkonaDialog :open="guide" :title="homepage.shadeGuideTitle" @close="guide = false">
        <p>{{ homepage.shadeGuideBody }}</p>
      </IkonaDialog>
    </div>
  </section>
</template>
