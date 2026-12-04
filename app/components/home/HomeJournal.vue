<script setup lang="ts">
import { homepage, homepageJournal } from '#shared/content/homepage'
import { editorialFrame, imageWebp } from '../editorial/frames'

const journalPhotographs = {
  methods: editorialFrame('choosing-hero'),
  shade: editorialFrame('shade-hero'),
  care: editorialFrame('care'),
}
const journalDestinations: Record<string, string> = {
  methods: '/journal/choosing-a-method',
  shade: '/journal/finding-your-shade',
  care: '/haircare-guide',
}
function journalHref(id: string) {
  return journalDestinations[id]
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
        <IkonaTextLink href="/journal">{{ homepage.journalAction }}</IkonaTextLink>
      </p>
      <ul class="ikona-journal-cards">
        <li v-for="article in homepageJournal" :key="article.id">
          <IkonaArticleCard
            :category="article.category"
            :title="article.title"
            :description="article.description"
            :src="journalPhotographs[article.id].src"
            :webp="imageWebp(journalPhotographs[article.id])"
            :alt="journalPhotographs[article.id].alt"
            :width="journalPhotographs[article.id].width"
            :height="journalPhotographs[article.id].height"
            :href="journalHref(article.id)"
          />
        </li>
      </ul>
    </div>
  </section>
</template>
