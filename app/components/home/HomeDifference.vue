<script setup lang="ts">
import { homepage, homepageDifferences } from '#shared/content/homepage'

</script>

<template>
  <section id="story" class="ikona-difference bg-ivory" aria-labelledby="story-heading">
    <div class="ikona-container ikona-difference-inner text-center">
      <IkonaSectionHeading
        id="story-heading"
        class="mx-auto max-w-2xl"
        :eyebrow="homepage.storyEyebrow"
        :title="homepage.storyTitle"
        :intro="homepage.storyIntro"
      />
      <ul class="ikona-difference-pillars">
        <li v-for="item in homepageDifferences" :key="item.title" class="ikona-difference-pillar">
          <span class="ikona-pillar-icon">
            <IkonaIcon :name="item.icon" />
          </span>
          <h3 class="ikona-h4 ikona-pillar-title">
            <a v-if="item.title === 'Premium quality'" href="/hair-quality">{{ item.title }}</a>
            <template v-else>{{ item.title }}</template>
          </h3>
          <p class="ikona-small ikona-pillar-copy">{{ item.body }}</p>
        </li>
      </ul>
      <div class="ikona-difference-action">
        <a class="ikona-text-link" href="/about">
          {{ homepage.storyAction }}
          <span aria-hidden="true">→</span>
        </a>
      </div>
    </div>
  </section>
</template>
