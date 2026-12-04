<script setup lang="ts">
import type { DeskDetail } from '#shared/shopify/professional-desk'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Professional application', robots: 'noindex, nofollow, noarchive' })

const route = useRoute()
const session = useDeskSession()
const fixture = computed(() => typeof route.query.fixture === 'string' ? route.query.fixture : '')
const loadingFixture = computed(() => fixture.value === 'loading')
const { data, error, status, refresh } = await useFetch<DeskDetail | { status: 'error', message: string }>(() => `/api/admin/professionals/${route.params.customerId}`, {
  query: computed(() => ({ fixture: loadingFixture.value ? undefined : fixture.value || undefined })),
  headers: computed((): HeadersInit | undefined => session.token.value ? { authorization: `Bearer ${session.token.value}` } : undefined),
  immediate: false,
  watch: false,
})

watch([fixture, session.state, session.token, () => route.params.customerId], () => {
  if (loadingFixture.value) {
    return
  }
  if (fixture.value || (session.state.value === 'ready' && session.token.value)) {
    void refresh()
  }
}, { immediate: true })

function isDeskDetail(value: unknown): value is DeskDetail {
  return typeof value === 'object' && value !== null && 'customerNumber' in value && 'customerBlock' in value
}

const detail = computed(() => isDeskDetail(data.value) ? data.value : null)
const failure = computed(() => {
  if (session.state.value === 'missing' && !fixture.value) {
    return 'Shopify Admin did not provide a session.'
  }
  if (error.value) {
    return 'The application could not be read.'
  }
  return typeof data.value === 'object' && data.value !== null && 'message' in data.value && typeof data.value.message === 'string' ? data.value.message : null
})
const waiting = computed(() => loadingFixture.value || status.value === 'pending' || (!fixture.value && session.state.value === 'pending'))
</script>

<template>
  <ClientOnly>
  <p v-if="waiting" class="ikona-desk__main" role="status">
    <s-spinner accessibility-label="Loading the application" />
    Loading the application.
  </p>
  <section v-else-if="failure" class="ikona-desk__main" role="alert">
    <s-banner tone="critical" heading="The application could not be read">
      <s-paragraph>Try again, or return to the application queue.</s-paragraph>
      <!-- eslint-disable-next-line vue/no-deprecated-slot-attribute -->
      <s-button slot="secondary-actions" type="button" variant="secondary" @click="refresh()">Try again</s-button>
    </s-banner>
    <p><NuxtLink to="/admin/professionals">Back to applications</NuxtLink></p>
  </section>
  <ProfessionalDeskDetail v-else-if="detail" :detail="detail" @decided="refresh()" />
  </ClientOnly>
</template>
