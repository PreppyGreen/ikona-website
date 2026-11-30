<script setup lang="ts">
const props = defineProps<{
  current: string
}>()

const route = useRoute()
const request = useRequestURL()
const crumbs = computed(() => [
  { name: 'Home', href: '/', current: false },
  { name: 'Shop', href: '/shop', current: false },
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
          item: `${request.origin}${crumb.href}`,
        })),
      }),
    },
  ],
}))
</script>

<template>
  <nav class="ikona-breadcrumbs" aria-label="Breadcrumb">
    <ol>
      <li v-for="(crumb, index) in crumbs" :key="crumb.name">
        <a v-if="!crumb.current" :href="crumb.href">{{ crumb.name }}</a>
        <span v-else aria-current="page">{{ crumb.name }}</span>
        <span v-if="index < crumbs.length - 1" aria-hidden="true"> / </span>
      </li>
    </ol>
  </nav>
</template>
