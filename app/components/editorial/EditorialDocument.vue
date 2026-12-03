<script setup lang="ts">
import type { EditorialDocument } from '#shared/editorial/document'
import { catalogueName, publicEditorialPath, readingMinutes } from '#shared/editorial/document'
import { editorialFrame } from './frames'

const props = withDefaults(defineProps<{
  document: EditorialDocument
  fixture?: boolean
  cards?: { slug: string, title: string, description: string, category: string, hero: EditorialDocument['hero'], href?: string }[]
  categoryLinks?: { title: string, href: string }[]
}>(), {
  fixture: true,
  cards: () => [],
  categoryLinks: () => [],
})

const request = useRequestURL()
const heroImage = computed(() => props.document.hero ? editorialFrame(props.document.hero) : null)
const gallery = computed(() => props.document.gallery.map(frame => ({ frame, image: editorialFrame(frame) })))
const formatDate = (value: string) => new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeZone: 'Europe/London',
}).format(new Date(`${value}T12:00:00Z`))
const updated = computed(() => formatDate(props.document.updatedAt))
const published = computed(() => props.document.publishedAt ? formatDate(props.document.publishedAt) : '')
const minutes = computed(() => readingMinutes(props.document.blocks))
const contents = computed(() => props.document.blocks.flatMap((block) => {
  if (block.type !== 'heading' || block.level !== 2 || !block.id) {
    return []
  }
  return [{ id: block.id, text: (block.parts ?? []).map(part => part.text).join('') }]
}))
const crumbs = computed(() => {
  const section = props.document.kind === 'guide'
    ? 'Guides'
    : props.document.kind === 'faq'
      ? 'Customer care'
      : props.document.kind === 'page'
        ? 'Stories'
        : 'Journal'
  return [
    { name: 'Home', href: '/' },
    { name: section, href: '' },
    { name: props.document.title, href: '' },
  ]
})
const split = computed(() => props.document.splitFrame ? editorialFrame(props.document.splitFrame) : null)
const featured = computed(() => props.document.kind === 'landing' ? props.cards[0] : null)
const gridCards = computed(() => props.document.kind === 'landing' ? props.cards.slice(1) : props.cards)
const showReading = computed(() => props.document.kind === 'page' || props.document.kind === 'guide' || props.document.kind === 'article')
const showHero = computed(() => Boolean(heroImage.value) && (props.document.kind === 'page' || props.document.kind === 'guide' || props.document.kind === 'article' || props.document.kind === 'category'))
const heroClass = computed(() => {
  if (props.document.kind === 'guide' || props.document.kind === 'category') {
    return 'editorial-hero-compact w-full object-cover'
  }
  return 'editorial-hero-landscape w-full object-cover'
})

useSeoMeta({
  title: () => props.document.seoTitle,
  description: () => props.document.seoDescription,
  robots: 'noindex, nofollow',
  ogTitle: () => props.document.seoTitle,
  ogDescription: () => props.document.seoDescription,
  ogImage: () => props.document.ogFrame ? `${request.origin}${editorialFrame(props.document.ogFrame).src}` : '',
})

const canonicalPath = computed(() => publicEditorialPath(props.document.kind, props.document.slug))

useHead(() => ({
  link: props.document.status === 'published'
    ? [{ rel: 'canonical', href: `${request.origin}${canonicalPath.value}` }]
    : [],
}))
</script>

<template>
  <article class="editorial-page bg-ivory text-espresso" :class="{ 'editorial-landing': document.kind === 'landing' }">
    <header class="ikona-container py-8 sm:py-10 lg:py-14">
      <div :class="document.kind === 'page' ? 'ikona-reading mx-auto' : ''">
      <nav class="ikona-breadcrumbs" aria-label="Breadcrumb">
        <ol>
          <li v-for="(crumb, index) in crumbs" :key="crumb.name">
            <a v-if="crumb.href" :href="crumb.href">{{ crumb.name }}</a>
            <span v-else :aria-current="index === crumbs.length - 1 ? 'page' : undefined">{{ crumb.name }}</span>
            <span v-if="index < crumbs.length - 1" aria-hidden="true"> / </span>
          </li>
        </ol>
      </nav>
      <p v-if="fixture" class="ikona-caption mt-6 text-ink-soft">Technical fixture. Not published commercial copy.</p>
      <IkonaSectionHeading
        class="mt-5 max-w-3xl"
        :level="1"
        :eyebrow="document.category || 'Editorial'"
        :title="document.title"
        :intro="document.introduction"
      />
      <p class="ikona-small mt-5 text-ink-soft">
        <template v-if="fixture">
          <span class="capitalize">{{ document.status }}</span>
          <span aria-hidden="true"> · </span>
        </template>
        <template v-if="document.kind === 'article'">
          <span>{{ minutes }} {{ minutes === 1 ? 'minute' : 'minutes' }} read</span>
          <span aria-hidden="true"> · </span>
        </template>
        <template v-if="published">
          <time :datetime="document.publishedAt">Published {{ published }}</time>
          <span aria-hidden="true"> · </span>
        </template>
        <time :datetime="document.updatedAt">Updated {{ updated }}</time>
      </p>
      </div>
    </header>

    <div v-if="showHero && heroImage" class="ikona-container">
      <img
        :class="heroClass"
        :src="heroImage.src"
        :alt="document.heroAlt"
        :width="heroImage.width"
        :height="heroImage.height"
        decoding="async"
      >
    </div>

    <div class="editorial-body ikona-container py-8 sm:py-10 lg:py-14">
      <div v-if="document.kind === 'landing'" class="grid gap-8 lg:gap-10">
        <nav v-if="categoryLinks.length" aria-label="Categories">
          <ul class="flex flex-wrap gap-x-6 gap-y-1">
            <li>
              <a class="editorial-category-link" :href="fixture ? `/preview/editorial/${document.slug}` : canonicalPath" aria-current="page">{{ document.title }}</a>
            </li>
            <li v-for="link in categoryLinks" :key="link.href">
              <a class="editorial-category-link" :href="link.href">{{ link.title }}</a>
            </li>
          </ul>
        </nav>
        <section v-if="featured && featured.hero" class="grid items-center gap-6 lg:grid-cols-2 lg:gap-10">
          <img
            class="aspect-[3/2] w-full object-cover"
            :src="editorialFrame(featured.hero).src"
            :alt="editorialFrame(featured.hero).alt"
            :width="editorialFrame(featured.hero).width"
            :height="editorialFrame(featured.hero).height"
            decoding="async"
          >
          <div>
            <p class="ikona-eyebrow text-espresso">{{ featured.category || 'Journal' }}</p>
            <h2 class="editorial-feature-title mt-2 text-espresso">
              <a :href="featured.href || `/preview/editorial/${featured.slug}`">{{ featured.title }}</a>
            </h2>
            <p class="ikona-body mt-2 text-espresso">{{ featured.description }}</p>
            <p class="mt-4">
              <IkonaTextLink :href="featured.href || `/preview/editorial/${featured.slug}`">Read article</IkonaTextLink>
            </p>
          </div>
        </section>
        <ul v-if="gridCards.length" class="grid items-start gap-8 sm:grid-cols-2 xl:grid-cols-3">
          <li v-for="(card, index) in gridCards" :key="card.slug">
            <IkonaArticleCard
              v-if="card.hero"
              :category="card.category || 'Journal'"
              :title="card.title"
              :description="card.description"
              :src="editorialFrame(card.hero).src"
              :alt="editorialFrame(card.hero).alt"
              :width="editorialFrame(card.hero).width"
              :height="editorialFrame(card.hero).height"
              :href="card.href || `/preview/editorial/${card.slug}`"
              :loading="index === 0 ? 'eager' : 'lazy'"
            />
          </li>
        </ul>
      </div>

      <div v-else-if="document.kind === 'category'">
        <ul v-if="gridCards.length" class="grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
          <li v-for="(card, index) in gridCards" :key="card.slug">
            <IkonaArticleCard
              v-if="card.hero"
              :category="card.category || 'Journal'"
              :title="card.title"
              :description="card.description"
              :src="editorialFrame(card.hero).src"
              :alt="editorialFrame(card.hero).alt"
              :width="editorialFrame(card.hero).width"
              :height="editorialFrame(card.hero).height"
              :href="card.href || `/preview/editorial/${card.slug}`"
              :loading="index === 0 ? 'eager' : 'lazy'"
            />
          </li>
        </ul>
      </div>

      <div v-else-if="document.kind === 'faq'" class="editorial-measure">
        <section v-for="(group, groupIndex) in document.groups" :key="group.title || groupIndex" :class="groupIndex ? 'mt-10' : ''">
          <h2 v-if="group.title" class="ikona-h2 mb-4 text-espresso">{{ group.title }}</h2>
          <IkonaAccordion :items="group.items.map((item, index) => ({ id: `${groupIndex}-${index}`, title: item.question, body: item.answer }))" />
        </section>
      </div>

      <div v-else-if="showReading" :class="document.kind === 'page' ? 'ikona-reading mx-auto' : 'editorial-measure'">
        <nav v-if="document.kind === 'guide' && document.showContents && contents.length" class="border-b border-line pb-6" aria-label="Contents">
          <h2 class="ikona-h3 text-espresso">Contents</h2>
          <ol class="mt-4 space-y-2">
            <li v-for="item in contents" :key="item.id">
              <a class="ikona-small text-espresso underline decoration-line underline-offset-4" :href="`#${item.id}`">{{ item.text }}</a>
            </li>
          </ol>
        </nav>
        <EditorialRichText :blocks="document.blocks" />
      </div>
      <div v-if="showReading && (split || gallery.length)" class="mt-10" :class="document.kind === 'page' ? 'editorial-wide mx-auto' : 'editorial-measure'">
        <section v-if="split && document.splitHeading" class="grid items-center gap-6 bg-stone p-5 md:grid-cols-2 md:p-8">
          <img
            class="aspect-[4/3] w-full object-cover"
            :src="split.src"
            :alt="split.alt"
            :width="split.width"
            :height="split.height"
            loading="lazy"
            decoding="async"
          >
          <div>
            <h2 class="ikona-h3 text-espresso">{{ document.splitHeading }}</h2>
            <p class="ikona-body mt-4 text-espresso">{{ document.splitBody }}</p>
          </div>
        </section>
        <ul v-if="gallery.length" class="editorial-gallery grid gap-6" :class="[split && document.splitHeading ? 'mt-10' : '', document.kind === 'page' ? 'md:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-3']">
          <li v-for="item in gallery" :key="item.frame">
            <figure>
              <img
                class="aspect-[4/3] w-full object-cover"
                :src="item.image.src"
                :alt="item.image.alt"
                :width="item.image.width"
                :height="item.image.height"
                loading="lazy"
                decoding="async"
              >
              <figcaption class="ikona-caption mt-3 text-ink-soft">{{ item.image.alt }}</figcaption>
            </figure>
          </li>
        </ul>
      </div>

      <aside v-if="document.actionHref && document.actionLabel" class="mt-10 border border-line bg-stone p-6 text-left sm:p-8" :class="document.kind === 'page' ? 'ikona-reading mx-auto' : 'editorial-measure'">
        <h2 class="ikona-h3 text-espresso">Continue</h2>
        <p class="mt-5">
          <IkonaTextLink :href="document.actionHref">{{ document.actionLabel }}</IkonaTextLink>
        </p>
      </aside>

      <section v-if="document.kind === 'article' && cards.length" class="mt-12" aria-labelledby="related-articles">
        <h2 id="related-articles" class="ikona-h2 text-espresso">Related reading</h2>
        <ul class="mt-6 grid gap-8 md:grid-cols-2 xl:grid-cols-3">
          <li v-for="card in cards" :key="card.slug">
            <IkonaArticleCard
              v-if="card.hero"
              :category="card.category || 'Journal'"
              :title="card.title"
              :description="card.description"
              :src="editorialFrame(card.hero).src"
              :alt="editorialFrame(card.hero).alt"
              :width="editorialFrame(card.hero).width"
              :height="editorialFrame(card.hero).height"
              :href="card.href || `/preview/editorial/${card.slug}`"
            />
          </li>
        </ul>
      </section>

      <section v-if="document.relatedProducts.length || document.relatedCollections.length" class="mt-12" aria-labelledby="related-shop">
        <h2 id="related-shop" class="ikona-h2 text-espresso">Discover the collection</h2>
        <p class="ikona-small mt-3 max-w-3xl text-ink-soft">Prices and availability are shown on each product page.</p>
        <ul class="mt-6 flex flex-col gap-4">
          <li v-for="handle in document.relatedProducts" :key="handle">
            <IkonaTextLink :href="`/products/${handle}`">{{ catalogueName(handle) }}</IkonaTextLink>
          </li>
          <li v-for="handle in document.relatedCollections" :key="handle">
            <IkonaTextLink :href="`/collections/${handle}`">{{ catalogueName(handle) }}</IkonaTextLink>
          </li>
        </ul>
      </section>
    </div>
  </article>
</template>
