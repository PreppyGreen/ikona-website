<script setup lang="ts">
import type { DeskQueuePage } from '#shared/shopify/professional-desk'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'IKONA Professionals', robots: 'noindex, nofollow, noarchive' })

const route = useRoute()
const session = useDeskSession()
const fixture = computed(() => typeof route.query.fixture === 'string' ? route.query.fixture : '')
const loadingFixture = computed(() => fixture.value === 'loading')
const { data, error, status, refresh } = await useFetch<DeskQueuePage | { status: 'error', message: string }>(() => new URL('/api/admin/professionals', import.meta.client ? window.location.origin : 'https://localhost').toString(), {
  query: computed(() => ({
    fixture: loadingFixture.value ? undefined : fixture.value || undefined,
    status: route.query.status,
    q: route.query.q,
    page: route.query.page,
    after: route.query.after,
  })),
  headers: computed((): HeadersInit | undefined => session.token.value ? { authorization: `Bearer ${session.token.value}` } : undefined),
  immediate: false,
  watch: false,
})

watch([fixture, session.state, session.token], () => {
  if (loadingFixture.value) {
    return
  }
  if (fixture.value || (session.state.value === 'ready' && session.token.value)) {
    void refresh()
  }
}, { immediate: true })

function isQueuePage(value: unknown): value is DeskQueuePage {
  return typeof value === 'object' && value !== null && 'records' in value && 'source' in value
}

const queue = computed(() => isQueuePage(data.value) ? data.value : null)
const failure = computed(() => {
  if (queue.value) {
    return null
  }
  if (session.state.value === 'missing' && !fixture.value) {
    return 'Shopify Admin did not provide a session.'
  }
  if (error.value) {
    const body = error.value.data
    if (typeof body === 'object' && body !== null && 'message' in body && typeof body.message === 'string') {
      return body.message
    }
    return 'Refresh the page and try again.'
  }
  return typeof data.value === 'object' && data.value !== null && 'message' in data.value && typeof data.value.message === 'string' ? data.value.message : null
})
const waiting = computed(() => !queue.value && (loadingFixture.value || status.value === 'pending' || (!fixture.value && session.state.value === 'pending')))

function openCustomer(customerNumber: string) {
  if (/^\d{1,20}$/.test(customerNumber)) {
    void navigateTo(`/admin/professionals/${customerNumber}`)
  }
}

function retry() {
  if (session.state.value === 'missing' && !fixture.value) {
    window.location.reload()
    return
  }
  void refresh()
}
</script>

<template>
  <ClientOnly>
  <p v-if="waiting" class="ikona-desk__main" role="status">
    <s-spinner accessibility-label="Loading applications" />
    Loading applications.
  </p>
  <section v-else-if="failure" class="ikona-desk__main">
    <s-banner tone="critical" heading="The application queue could not be read">
      <s-paragraph>{{ failure }}</s-paragraph>
      <!-- eslint-disable-next-line vue/no-deprecated-slot-attribute -->
      <s-button slot="secondary-actions" type="button" variant="secondary" @click="retry">Try again</s-button>
    </s-banner>
  </section>
  <ProfessionalDeskQueue v-else-if="queue" :queue="queue" :refreshing="status === 'pending'" @open="openCustomer" @refresh="retry" />
  </ClientOnly>
</template>
