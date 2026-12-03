<script setup lang="ts">
import { homepage, homepageJournal } from '#shared/content/homepage'
import { homePhotographs } from './photography'

const developmentOpen = useDevelopmentEditorial()
const journalDestinations: Record<string, string> = {
  methods: '/journal/choosing-a-method',
  shade: '/journal/finding-your-shade',
  care: '/journal/caring-for-extensions',
}
const exploreHref = developmentOpen ? '/journal' : ''

function journalHref(id: string) {
  return developmentOpen ? journalDestinations[id] : undefined
}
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
        <IkonaTextLink v-if="exploreHref" :href="exploreHref">{{ homepage.journalAction }}</IkonaTextLink>
        <span v-else class="ikona-text-link">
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
            :webp="homePhotographs.journal[article.id].webp"
            :alt="homePhotographs.journal[article.id].alt"
            :width="homePhotographs.journal[article.id].width"
            :height="homePhotographs.journal[article.id].height"
            :href="journalHref(article.id)"
          />
        </li>
      </ul>
    </div>
  </section>
</template>
