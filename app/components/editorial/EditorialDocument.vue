<script setup lang="ts">
import type { EditorialDocument } from '#shared/editorial/document'
import { catalogueName, publicEditorialPath, readingMinutes } from '#shared/editorial/document'
import { editorialFrame, imageWebp } from './frames'

const props = withDefaults(defineProps<{
  document: EditorialDocument
  fixture?: boolean
  review?: boolean
  cards?: { slug: string, title: string, description: string, category: string, hero: EditorialDocument['hero'], href?: string }[]
  categoryLinks?: { title: string, href: string }[]
}>(), {
  fixture: true,
  review: true,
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
const published = computed(() => props.document.status === 'published' && props.document.publishedAt ? formatDate(props.document.publishedAt) : '')
const showPublishedDate = computed(() => Boolean(published.value))
const showUpdatedDate = computed(() => {
  if (!props.document.updatedAt) {
    return false
  }
  return !(showPublishedDate.value && props.document.publishedAt === props.document.updatedAt)
})
const minutes = computed(() => readingMinutes(props.document.blocks))
const contents = computed(() => props.document.blocks.flatMap((block) => {
  if (block.note || block.type !== 'heading' || block.level !== 2 || !block.id) {
    return []
  }
  return [{ id: block.id, text: (block.parts ?? []).map(part => part.text).join('') }]
}))
const reviewNotes = computed(() => props.review && props.document.status !== 'published' ? props.document.blocks.filter(block => block.note) : [])
const showSidebar = computed(() => props.document.kind === 'guide' && props.document.showContents && contents.value.length >= 2)
const showDates = computed(() => props.document.kind === 'article' || props.document.kind === 'guide')
const discoveryHandles = ['genius-wefts', 'nano-extensions', 'invisi-tapes']
const visibleCollections = computed(() => {
  const selected = props.document.relatedCollections
  if (selected.includes('hair-extensions')) {
    return discoveryHandles
  }
  return discoveryHandles.filter(handle => selected.includes(handle))
})
const showViewAll = computed(() => props.document.relatedCollections.includes('hair-extensions') && props.document.actionHref !== '/collections/hair-extensions')
const crumbs = computed(() => {
  const legal = ['privacy-policy', 'terms', 'cookie-policy'].includes(props.document.slug)
  const section = legal
    ? 'Customer care'
    : props.document.kind === 'guide'
      ? 'Guides'
      : props.document.kind === 'faq'
        ? 'Customer care'
        : props.document.kind === 'page'
          ? 'Stories'
          : 'The IKONA Journal'
  const sectionHref = legal
    ? '/faq'
    : props.document.kind === 'article' || props.document.kind === 'category'
      ? '/journal'
      : ''
  const shopGuide = props.document.kind === 'guide' && ['length', 'colour', 'methods', 'hair-care'].includes(props.document.slug)
  const middle = ['our-story', 'delivery-returns', 'contact', 'customer-care', 'journal'].includes(props.document.slug)
    ? []
    : shopGuide
      ? [{ name: 'Shop', href: '/shop' }]
      : [{ name: section, href: sectionHref }]
  return [
    { name: 'Home', href: '/' },
    ...middle,
    { name: props.document.crumb || props.document.title, href: '' },
  ]
})
const split = computed(() => props.document.splitFrame ? editorialFrame(props.document.splitFrame) : null)
const route = useRoute()
const journalTopics = [
  { label: 'All articles', topic: '', category: '' },
  { label: 'Extension guides', topic: 'extension-guides', category: 'Extension guides' },
  { label: 'Shade matching', topic: 'colour', category: 'Shade matching' },
  { label: 'Haircare', topic: 'haircare', category: 'Guides' },
  { label: 'Inspiration', topic: 'inspiration', category: 'Inspiration' },
] as const
const articleCategories = computed(() => new Set(props.cards.map(card => card.category).filter(Boolean)))
const requestedTopic = computed(() => props.document.slug === 'journal' ? String(route.query.topic ?? '') : '')
const activeTopic = computed(() => {
  const match = journalTopics.find(item => item.topic && item.topic === requestedTopic.value)
  if (!match || !articleCategories.value.has(match.category)) {
    return ''
  }
  return match.topic
})
const articleLinks = computed(() => journalTopics.flatMap((item) => {
  if (item.category && !articleCategories.value.has(item.category)) {
    return []
  }
  return [{
    label: item.label,
    href: item.topic ? `/journal?topic=${item.topic}` : '/journal',
    current: activeTopic.value === item.topic,
  }]
}))
const topicCategory = computed(() => journalTopics.find(item => item.topic && item.topic === activeTopic.value)?.category ?? '')
const featured = computed(() => {
  if (props.document.kind !== 'landing') {
    return null
  }
  const first = props.cards[0]
  if (!first?.hero) {
    return null
  }
  if (topicCategory.value && first.category !== topicCategory.value) {
    return null
  }
  return first
})
const gridCards = computed(() => {
  if (props.document.kind !== 'landing') {
    return props.cards
  }
  const source = topicCategory.value ? props.cards.filter(card => card.category === topicCategory.value) : props.cards
  const lead = featured.value
  return lead ? source.filter(card => card.slug !== lead.slug) : source
})
function cardColumns(count: number) {
  if (count === 2) return 'pair'
  if (count > 2) return 'many'
  return 'single'
}
const showReading = computed(() => props.document.kind === 'page' || props.document.kind === 'guide' || props.document.kind === 'article')
const contentAligned = computed(() => ['length', 'colour', 'hair-care', 'methods', 'our-story', 'finding-your-shade', 'choosing-a-method', 'privacy-policy', 'terms', 'cookie-policy'].includes(props.document.slug))
const showHero = computed(() => Boolean(heroImage.value) && (props.document.kind === 'page' || props.document.kind === 'guide' || props.document.kind === 'article' || props.document.kind === 'category'))
const lengthColumns = computed(() => props.document.slug === 'length' && showHero.value)
const lengthChoice = computed(() => props.document.slug === 'length'
  ? props.document.blocks.find(block => block.type === 'stone' && block.heading) ?? null
  : null)
const columnBlocks = computed(() => lengthChoice.value
  ? props.document.blocks.filter(block => block !== lengthChoice.value)
  : props.document.blocks)
const heroClass = computed(() => {
  const frame = props.document.kind === 'category' ? 'editorial-hero-compact' : 'editorial-hero-landscape'
  return `${frame} w-full object-cover`
})
const heroPosition = computed(() => ({ objectPosition: props.document.heroPosition }))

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
  <CustomerCareContact v-if="document.slug === 'contact'" :document="document" />
  <CustomerCareDelivery v-else-if="document.slug === 'delivery-returns'" :title="document.title" :introduction="document.introduction" />
  <article v-else class="editorial-page bg-ivory text-espresso" :class="{ 'editorial-landing': document.kind === 'landing', 'editorial-aligned': contentAligned, 'editorial-guide': document.kind === 'guide', 'editorial-colour': document.slug === 'colour', 'editorial-methods': document.slug === 'methods', 'editorial-shade': document.slug === 'finding-your-shade', 'editorial-choosing': document.slug === 'choosing-a-method', 'editorial-story': document.slug === 'our-story', 'editorial-article': document.kind === 'article' }">
    <header class="editorial-header ikona-container">
      <div :class="showReading && !contentAligned ? 'ikona-reading mx-auto' : ''">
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
        class="mt-5"
        :class="{ 'max-w-3xl': document.kind !== 'landing' && !contentAligned }"
        :level="1"
        :eyebrow="document.category || 'Editorial'"
        :title="document.title"
        :intro="document.introduction"
      />
      <div v-if="document.headerActions && document.actionHref && document.actionLabel" class="editorial-header-actions mt-6">
        <IkonaButton :href="document.actionHref">{{ document.actionLabel }}</IkonaButton>
        <IkonaTextLink v-if="document.secondaryLabel && document.secondaryHref" :href="document.secondaryHref">{{ document.secondaryLabel }}</IkonaTextLink>
      </div>
      <p v-if="showDates && (document.kind === 'article' || showPublishedDate || showUpdatedDate)" class="ikona-small mt-5 text-ink-soft">
        <template v-if="document.kind === 'article'">
          <span>{{ minutes }} {{ minutes === 1 ? 'minute' : 'minutes' }} read</span>
        </template>
        <template v-if="showPublishedDate">
          <span v-if="document.kind === 'article'" aria-hidden="true"> · </span>
          <time :datetime="document.publishedAt">Published {{ published }}</time>
        </template>
        <template v-if="showUpdatedDate">
          <span v-if="document.kind === 'article' || showPublishedDate" aria-hidden="true"> · </span>
          <time :datetime="document.updatedAt">Updated {{ updated }}</time>
        </template>
      </p>
      </div>
    </header>

    <div v-if="showHero && heroImage && !showSidebar && !lengthColumns" class="ikona-container">
      <IkonaPhotograph
        :class="heroClass"
        :style="heroPosition"
        :src="heroImage.src"
        :webp="imageWebp(heroImage)"
        :alt="document.heroAlt"
        :width="heroImage.width"
        :height="heroImage.height"
        fetchpriority="high"
      /></div>

    <div class="editorial-body" :class="{ 'ikona-container': document.kind !== 'landing' && !lengthColumns }">
      <div v-if="document.kind === 'landing'" class="grid gap-8 lg:gap-10">
        <nav v-if="categoryLinks.length" class="ikona-container" aria-label="Categories">
          <ul class="flex flex-wrap gap-x-6 gap-y-1">
            <li>
              <a class="editorial-category-link" :href="fixture ? `/preview/editorial/${document.slug}` : canonicalPath" aria-current="page">{{ document.title }}</a>
            </li>
            <li v-for="link in categoryLinks" :key="link.href">
              <a class="editorial-category-link" :href="link.href">{{ link.title }}</a>
            </li>
          </ul>
        </nav>
        <section v-if="featured && featured.hero" class="editorial-feature bg-stone">
          <div class="ikona-container grid items-center gap-6 py-5 md:py-8 lg:grid-cols-2 lg:gap-10">
          <div class="editorial-feature-media">
            <IkonaPhotograph
              class="aspect-[3/2] w-full object-cover"
              :src="editorialFrame(featured.hero).src"
              :webp="imageWebp(editorialFrame(featured.hero))"
              :alt="editorialFrame(featured.hero).alt"
              :width="editorialFrame(featured.hero).width"
              :height="editorialFrame(featured.hero).height"
              fetchpriority="high"
            />
          </div>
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
          </div>
        </section>
        <nav v-if="document.slug === 'journal'" class="ikona-container" aria-label="Articles">
          <ul class="flex flex-wrap gap-x-6 gap-y-1">
            <li v-for="link in articleLinks" :key="link.label">
              <a class="editorial-category-link" :href="link.href" :aria-current="link.current ? 'page' : undefined">{{ link.label }}</a>
            </li>
          </ul>
        </nav>
        <ul v-if="gridCards.length" class="ikona-container editorial-card-grid grid items-stretch gap-8 sm:grid-cols-2 xl:grid-cols-3" :data-columns="cardColumns(gridCards.length)">
          <li v-for="(card, index) in gridCards" :key="card.slug">
            <IkonaArticleCard
              v-if="card.hero"
              :category="card.category || 'Journal'"
              :title="card.title"
              :description="card.description"
              :src="editorialFrame(card.hero).src"
              :webp="imageWebp(editorialFrame(card.hero))"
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
        <ul v-if="gridCards.length" class="editorial-card-grid grid items-stretch gap-8 sm:grid-cols-2 xl:grid-cols-3" :data-columns="cardColumns(gridCards.length)">
          <li v-for="(card, index) in gridCards" :key="card.slug">
            <IkonaArticleCard
              v-if="card.hero"
              :category="card.category || 'Journal'"
              :title="card.title"
              :description="card.description"
              :src="editorialFrame(card.hero).src"
              :webp="imageWebp(editorialFrame(card.hero))"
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

      <div v-else-if="showReading" :class="lengthColumns ? 'editorial-length-layout ikona-container' : showSidebar ? 'editorial-layout editorial-layout-sidebar' : 'editorial-stage'">
        <div v-if="lengthColumns && heroImage" class="editorial-length-hero">
          <IkonaPhotograph
            :class="heroClass"
            :style="heroPosition"
            :src="heroImage.src"
            :webp="imageWebp(heroImage)"
            :alt="document.heroAlt"
            :width="heroImage.width"
            :height="heroImage.height"
            fetchpriority="high"
          />
        </div>
        <nav v-if="showSidebar" class="editorial-sidebar" aria-label="Contents">
          <h2 class="ikona-h3 text-espresso">Contents</h2>
          <ol class="mt-4 space-y-2">
            <li v-for="item in contents" :key="item.id">
              <a class="ikona-small text-espresso underline decoration-line underline-offset-4" :href="`#${item.id}`">{{ item.text }}</a>
            </li>
          </ol>
          <h3 v-if="visibleCollections.length" class="ikona-h4 mt-8 text-espresso">Collection</h3>
          <ul v-if="visibleCollections.length" class="mt-3 space-y-2">
            <li v-for="handle in visibleCollections" :key="handle">
              <a class="ikona-small text-espresso underline decoration-line underline-offset-4" :href="`/collections/${handle}`">{{ catalogueName(handle) }}</a>
            </li>
          </ul>
        </nav>
        <div class="editorial-column">
          <IkonaPhotograph
            v-if="showSidebar && showHero && heroImage"
            :class="heroClass"
            :style="heroPosition"
            :src="heroImage.src"
            :webp="imageWebp(heroImage)"
            :alt="document.heroAlt"
            :width="heroImage.width"
            :height="heroImage.height"
            fetchpriority="high"
          />
          <EditorialRichText :blocks="columnBlocks" :preview="review && document.status !== 'published'" />
          <EditorialCallToAction
            v-if="document.slug !== 'methods' && document.slug !== 'finding-your-shade' && document.actionHref && document.actionLabel"
            class="mt-10"
            :heading="document.ctaHeading"
            :body="document.ctaBody"
            :primary-label="document.actionLabel"
            :primary-href="document.actionHref"
            :secondary-label="document.secondaryLabel"
            :secondary-href="document.secondaryHref"
          />
        </div>
      </div>
      <section v-if="lengthChoice" class="length-choice bg-stone text-espresso" aria-labelledby="choosing-length-heading">
        <div class="ikona-container">
          <h2 id="choosing-length-heading" class="ikona-h2">{{ lengthChoice.heading }}</h2>
          <p v-if="lengthChoice.body" class="ikona-body mt-4">{{ lengthChoice.body }}</p>
        </div>
      </section>
      <div v-if="showReading && (split || gallery.length)" class="mt-10" :class="document.kind === 'page' ? 'editorial-wide mx-auto' : 'editorial-measure'">
        <section v-if="split && document.splitHeading" class="grid items-center gap-6 bg-stone p-5 md:grid-cols-2 md:p-8">
          <IkonaPhotograph
            class="aspect-[4/3] w-full object-cover"
            :src="split.src"
            :webp="imageWebp(split)"
            :alt="split.alt"
            :width="split.width"
            :height="split.height"
            loading="lazy"
          />
          <div>
            <h2 class="ikona-h3 text-espresso">{{ document.splitHeading }}</h2>
            <p class="ikona-body mt-4 text-espresso">{{ document.splitBody }}</p>
          </div>
        </section>
        <ul v-if="gallery.length" class="editorial-gallery grid gap-6" :class="[split && document.splitHeading ? 'mt-10' : '', document.kind === 'page' ? 'md:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-3']">
          <li v-for="item in gallery" :key="item.frame">
            <figure>
              <IkonaPhotograph
                class="aspect-[4/3] w-full object-cover"
                :src="item.image.src"
                :webp="imageWebp(item.image)"
                :alt="item.image.alt"
                :width="item.image.width"
                :height="item.image.height"
                loading="lazy"
              />
              <figcaption class="ikona-caption mt-3 text-ink-soft">{{ item.image.alt }}</figcaption>
            </figure>
          </li>
        </ul>
      </div>

      <EditorialCallToAction
        v-if="!showReading && document.actionHref && document.actionLabel"
        class="editorial-layout mt-10"
        :heading="document.ctaHeading"
        :body="document.ctaBody"
        :primary-label="document.actionLabel"
        :primary-href="document.actionHref"
        :secondary-label="document.secondaryLabel"
        :secondary-href="document.secondaryHref"
      />

      <section v-if="document.kind === 'article' && cards.length" class="mt-12" aria-labelledby="related-articles">
        <h2 id="related-articles" class="ikona-h2 text-espresso">Related reading</h2>
        <ul class="editorial-card-grid mt-6 grid items-stretch gap-8 md:grid-cols-2 xl:grid-cols-3" :data-columns="cardColumns(cards.length)">
          <li v-for="card in cards" :key="card.slug">
            <IkonaArticleCard
              v-if="card.hero"
              :category="card.category || 'Journal'"
              :title="card.title"
              :description="card.description"
              :src="editorialFrame(card.hero).src"
              :webp="imageWebp(editorialFrame(card.hero))"
              :alt="editorialFrame(card.hero).alt"
              :width="editorialFrame(card.hero).width"
              :height="editorialFrame(card.hero).height"
              :href="card.href || `/preview/editorial/${card.slug}`"
            />
          </li>
        </ul>
      </section>

      <EditorialCollectionDiscovery
        v-if="visibleCollections.length"
        class="mt-16"
        :class="{ 'ikona-container': lengthColumns }"
        :handles="visibleCollections"
        :view-all="showViewAll"
        :heading="document.discoveryHeading || 'Discover the collection'"
        :intro="document.discoveryIntro"
      />
      <EditorialReviewNotes v-if="reviewNotes.length" class="mt-16" :class="{ 'ikona-container': lengthColumns }" :blocks="reviewNotes" />
    </div>
    <section v-if="document.slug === 'methods' && document.ctaHeading && document.actionHref && document.actionLabel" class="methods-close bg-burgundy text-champagne" aria-labelledby="methods-close-heading">
      <div class="ikona-container">
        <h2 id="methods-close-heading" class="ikona-h3">{{ document.ctaHeading }}</h2>
        <p v-if="document.ctaBody" class="ikona-body mt-3">{{ document.ctaBody }}</p>
        <div class="mt-6">
          <IkonaButton variant="champagne" :href="document.actionHref">{{ document.actionLabel }}</IkonaButton>
        </div>
      </div>
    </section>
    <section v-if="document.slug === 'finding-your-shade' && document.ctaHeading && document.actionHref && document.actionLabel" class="article-close bg-burgundy text-champagne" aria-labelledby="shade-close-heading">
      <div class="ikona-container">
        <h2 id="shade-close-heading" class="ikona-h3">{{ document.ctaHeading }}</h2>
        <div class="mt-6">
          <IkonaButton variant="champagne" :href="document.actionHref">{{ document.actionLabel }}</IkonaButton>
        </div>
      </div>
    </section>
    <section v-if="document.slug === 'journal'" class="journal-close bg-burgundy text-champagne" aria-labelledby="journal-close-heading">
      <div class="ikona-container">
        <h2 id="journal-close-heading" class="editorial-benefit-figure">Your iconic hair journey starts here.</h2>
        <p class="ikona-body mt-4">Discover our signature collection of luxury hair extensions.</p>
        <div class="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <IkonaButton variant="champagne" href="/collections/hair-extensions">Explore the collection</IkonaButton>
          <IkonaTextLink href="/shade-match">Find your shade</IkonaTextLink>
        </div>
      </div>
    </section>
  </article>
</template>
