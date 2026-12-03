<script setup lang="ts">
import type { EditorialBlock, EditorialPart } from '#shared/editorial/document'
import { editorialFrame } from './frames'

defineProps<{
  blocks: EditorialBlock[]
}>()

function external(href: string) {
  return href.startsWith('https://')
}
</script>

<template>
  <div class="editorial-prose">
    <template v-for="(block, index) in blocks" :key="index">
      <component
        :is="`h${block.level}`"
        v-if="block.type === 'heading'"
        :id="block.id"
        :class="block.level === 2 ? 'ikona-h2 mt-10 text-espresso scroll-mt-28' : 'ikona-h3 mt-8 text-espresso scroll-mt-28'"
      >
        <template v-for="(part, partIndex) in block.parts" :key="partIndex">
          <a v-if="part.type === 'link'" :href="part.href" class="ikona-text-link" :rel="external(part.href || '') ? 'noopener noreferrer' : undefined">{{ part.text }}</a>
          <template v-else>{{ part.text }}</template>
        </template>
      </component>
      <p v-else-if="block.type === 'paragraph'" class="ikona-body mt-5 text-espresso">
        <template v-for="(part, partIndex) in block.parts" :key="partIndex">
          <a v-if="part.type === 'link'" :href="part.href" class="underline decoration-line underline-offset-4" :rel="external(part.href || '') ? 'noopener noreferrer' : undefined">{{ part.text }}</a>
          <template v-else>{{ part.text }}</template>
        </template>
      </p>
      <ul v-else-if="block.type === 'list'" class="mt-5 list-disc space-y-2 pl-5">
        <li v-for="(item, itemIndex) in block.items" :key="itemIndex" class="ikona-body text-espresso">
          <template v-for="(part, partIndex) in item" :key="partIndex">
            <a v-if="part.type === 'link'" :href="part.href" class="underline decoration-line underline-offset-4">{{ part.text }}</a>
            <template v-else>{{ (part as EditorialPart).text }}</template>
          </template>
        </li>
      </ul>
      <ol v-else-if="block.type === 'steps'" class="mt-5 list-decimal space-y-3 pl-5">
        <li v-for="(item, itemIndex) in block.items" :key="itemIndex" class="ikona-body text-espresso">
          <template v-for="(part, partIndex) in item" :key="partIndex">
            <a v-if="part.type === 'link'" :href="part.href" class="underline decoration-line underline-offset-4">{{ part.text }}</a>
            <template v-else>{{ (part as EditorialPart).text }}</template>
          </template>
        </li>
      </ol>
      <div v-else-if="block.type === 'table'" class="mt-6 overflow-x-auto">
        <table class="w-full min-w-[20rem] border-collapse text-left">
          <thead>
            <tr class="border-b border-line">
              <th v-for="header in block.headers" :key="header" scope="col" class="ikona-small px-3 py-3 font-medium text-espresso">{{ header }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, rowIndex) in block.rows" :key="rowIndex" class="border-b border-line">
              <td v-for="(cell, cellIndex) in row" :key="cellIndex" class="ikona-small px-3 py-3 text-espresso">{{ cell }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <figure v-else-if="block.type === 'figure' && block.frame" class="mt-8">
        <img
          class="aspect-[3/2] w-full object-cover"
          :src="editorialFrame(block.frame).src"
          :alt="block.caption || editorialFrame(block.frame).alt"
          :width="editorialFrame(block.frame).width"
          :height="editorialFrame(block.frame).height"
          loading="lazy"
          decoding="async"
        >
        <figcaption v-if="block.caption" class="ikona-caption mt-3 text-ink-soft">{{ block.caption }}</figcaption>
      </figure>
    </template>
  </div>
</template>
