<script setup lang="ts">
import { homepage, homepageJournal } from '#shared/content/homepage'
import { homePhotographs } from './photography'
</script>

<template>
  <section id="journal" class="bg-ivory" aria-labelledby="journal-heading">
    <div class="ikona-container ikona-journal py-12 lg:py-24">
      <IkonaSectionHeading
        id="journal-heading"
        class="ikona-journal-header max-w-xl"
        :eyebrow="homepage.journalEyebrow"
        :title="homepage.journalTitle"
        :intro="homepage.journalIntro"
      />
      <p class="ikona-journal-explore">
        <span class="ikona-text-link">
          {{ homepage.journalAction }}
          <span aria-hidden="true">→</span>
        </span>
      </p>
      <ul class="ikona-journal-cards">
        <li v-for="article in homepageJournal" :key="article.id">
          <IkonaArticleCard
            :category="article.category"
            :title="article.title"
            :description="article.description"
            :src="homePhotographs.journal[article.id].src"
            :alt="homePhotographs.journal[article.id].alt"
            :width="homePhotographs.journal[article.id].width"
            :height="homePhotographs.journal[article.id].height"
          />
        </li>
      </ul>
    </div>
  </section>
</template>
