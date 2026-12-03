<script setup lang="ts">
import type { EditorialBlock, EditorialPart } from '#shared/editorial/document'
import { developmentCustomerPath } from '#shared/editorial/development'
import { editorialFrame, imageWebp } from './frames'

const props = withDefaults(defineProps<{
  blocks: EditorialBlock[]
  notes?: boolean
  preview?: boolean
}>(), {
  notes: false,
  preview: false,
})

const visible = computed(() => props.blocks.filter(block => props.notes || !block.note))
const developmentOpen = useDevelopmentEditorial()

function external(href: string) {
  return href.startsWith('https://')
}

function present(href?: string) {
  if (!href) {
    return ''
  }
  if (!href.startsWith('editorial:')) {
    return href
  }
  const slug = href.slice('editorial:'.length)
  if (props.preview) {
    return `/preview/editorial/${slug}`
  }
  return developmentOpen ? developmentCustomerPath(slug) ?? '' : ''
}

function reversed(index: number) {
  const prior = visible.value.slice(0, index).filter(block => block.type === 'split' || block.type === 'method').length
  return prior % 2 === 1
}
</script>

<template>
  <div class="editorial-prose">
    <template v-for="(block, index) in visible" :key="index">
      <p v-if="block.note && !visible[index - 1]?.note" class="editorial-note-label ikona-eyebrow mt-10 text-ink-soft">Editorial note</p>
      <component
        :is="`h${block.level}`"
        v-if="block.type === 'heading'"
        :id="block.id"
        :class="block.level === 2 ? 'ikona-h2 mt-10 text-espresso scroll-mt-28' : 'ikona-h3 mt-8 text-espresso scroll-mt-28'"
      >
        <template v-for="(part, partIndex) in block.parts" :key="partIndex">
          <a v-if="part.type === 'link' && present(part.href)" :href="present(part.href)" class="ikona-text-link" :rel="external(part.href || '') ? 'noopener noreferrer' : undefined">{{ part.text }}</a>
          <template v-else>{{ part.text }}</template>
        </template>
      </component>
      <p v-else-if="block.type === 'paragraph'" class="ikona-body mt-5 text-espresso">
        <template v-for="(part, partIndex) in block.parts" :key="partIndex">
          <a v-if="part.type === 'link' && present(part.href)" :href="present(part.href)" class="underline decoration-line underline-offset-4" :rel="external(part.href || '') ? 'noopener noreferrer' : undefined">{{ part.text }}</a>
          <template v-else>{{ part.text }}</template>
        </template>
      </p>
      <ul v-else-if="block.type === 'list'" class="mt-5 list-disc space-y-2 pl-5">
        <li v-for="(item, itemIndex) in block.items" :key="itemIndex" class="ikona-body text-espresso">
          <template v-for="(part, partIndex) in item" :key="partIndex">
            <a v-if="part.type === 'link' && present(part.href)" :href="present(part.href)" class="underline decoration-line underline-offset-4">{{ part.text }}</a>
            <template v-else>{{ (part as EditorialPart).text }}</template>
          </template>
        </li>
      </ul>
      <ol v-else-if="block.type === 'steps'" class="mt-5 list-decimal space-y-3 pl-5">
        <li v-for="(item, itemIndex) in block.items" :key="itemIndex" class="ikona-body text-espresso">
          <template v-for="(part, partIndex) in item" :key="partIndex">
            <a v-if="part.type === 'link' && present(part.href)" :href="present(part.href)" class="underline decoration-line underline-offset-4">{{ part.text }}</a>
            <template v-else>{{ (part as EditorialPart).text }}</template>
          </template>
        </li>
      </ol>
      <div v-else-if="block.type === 'table'" class="editorial-comparison mt-6">
        <table class="editorial-comparison-table">
          <thead>
            <tr>
              <th v-for="header in block.headers" :key="header" scope="col">{{ header }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, rowIndex) in block.rows" :key="rowIndex">
              <th scope="row">{{ row[0] }}</th>
              <td v-for="(cell, cellIndex) in row.slice(1)" :key="cellIndex" :data-label="block.headers?.[cellIndex + 1]">{{ cell }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <EditorialLengthComparison v-else-if="block.type === 'lengths'" :lengths="block.lengths" :notice="block.notice" :weights-intro="block.body" />
      <EditorialSplitFeature v-else-if="block.type === 'split'" :frame="block.frame" :heading="block.heading" :kicker="block.kicker" :body="block.body" :action="block.action" :href="present(block.href)" :reverse="reversed(index)" />
      <EditorialFullBleedImage v-else-if="block.type === 'bleed'" :frame="block.frame" />
      <EditorialPullQuote v-else-if="block.type === 'quote'" :body="block.body" />
      <EditorialProductColumns v-else-if="block.type === 'products'" :products="block.products" />
      <EditorialMethodFeature v-else-if="block.type === 'method'" :frame="block.frame" :heading="block.heading" :kicker="block.kicker" :body="block.body" :specs="block.specs" :action="block.action" :href="present(block.href)" :reverse="reversed(index)" />
      <EditorialProfessionalBenefit v-else-if="block.type === 'benefit'" :heading="block.heading" :body="block.body" :action="block.action" :href="present(block.href)" :secondary="block.secondary" :secondary-href="present(block.secondaryHref)" />
      <EditorialProcessSteps v-else-if="block.type === 'process'" :steps="block.process" />
      <EditorialClosingStatement v-else-if="block.type === 'closing'" :kicker="block.kicker" :heading="block.heading" :body="block.body" :action="block.action" :href="present(block.href)" />
      <EditorialStoneBand v-else-if="block.type === 'stone'" :heading="block.heading" :body="block.body" :action="block.action" :href="present(block.href)" />
      <EditorialShadeRow v-else-if="block.type === 'shades'" :heading="block.heading" :body="block.body" :action="block.action" :href="present(block.href)" />
      <figure v-else-if="block.type === 'figure' && block.frame" class="mt-8">
        <IkonaPhotograph
          class="aspect-[3/2] w-full object-cover"
          :src="editorialFrame(block.frame).src"
          :webp="imageWebp(editorialFrame(block.frame))"
          :alt="block.caption || editorialFrame(block.frame).alt"
          :width="editorialFrame(block.frame).width"
          :height="editorialFrame(block.frame).height"
          loading="lazy"
        />
        <figcaption v-if="block.caption" class="ikona-caption mt-3 text-ink-soft">{{ block.caption }}</figcaption>
      </figure>
    </template>
  </div>
</template>
