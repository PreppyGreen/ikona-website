<script setup lang="ts">
import { canonicalOrigin } from '#shared/seo/indexing'

const props = withDefaults(defineProps<{
  current: string
  trail?: { name: string, href: string }[]
}>(), {
  trail: () => [],
})

const route = useRoute()
const origin = canonicalOrigin(useRuntimeConfig().public.siteUrl)
const crumbs = computed(() => [
  { name: 'Home', href: '/', current: false },
  { name: 'Shop', href: '/shop', current: false },
  ...props.trail.map(crumb => ({ name: crumb.name, href: crumb.href, current: false })),
  { name: props.current, href: route.path, current: true },
])

useHead(() => ({
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.value.map((crumb, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: crumb.name,
          ...(origin ? { item: `${origin}${crumb.href}` } : {}),
        })),
      }),
    },
  ],
}))
</script>

<template>
  <nav class="ikona-breadcrumbs" aria-label="Breadcrumb">
    <ol>
      <li v-for="(crumb, index) in crumbs" :key="crumb.href">
        <a v-if="!crumb.current" :href="crumb.href">{{ crumb.name }}</a>
        <span v-else aria-current="page">{{ crumb.name }}</span>
        <span v-if="index < crumbs.length - 1" aria-hidden="true"> / </span>
      </li>
    </ol>
  </nav>
</template>
