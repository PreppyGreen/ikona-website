<script setup lang="ts">
import { homepage, homepageCollections } from '#shared/content/homepage'
import { homePhotographs } from './photography'
</script>

<template>
  <section id="collections" class="bg-ivory" aria-labelledby="collections-heading">
    <div class="ikona-container py-12 lg:py-24">
      <IkonaSectionHeading
        id="collections-heading"
        :eyebrow="homepage.collectionsEyebrow"
        :title="homepage.collectionsTitle"
      />
      <ul class="mt-8 grid gap-6 md:grid-cols-3 md:gap-10">
        <li v-for="collection in homepageCollections" :key="collection.id">
          <IkonaCollectionCard
            :title="collection.title"
            :detail="collection.detail"
            :src="homePhotographs.collections[collection.id].src"
            :webp="homePhotographs.collections[collection.id].webp"
            :alt="homePhotographs.collections[collection.id].alt"
            :width="homePhotographs.collections[collection.id].width"
            :height="homePhotographs.collections[collection.id].height"
            :href="collection.href"
          />
        </li>
      </ul>
    </div>
  </section>
</template>
