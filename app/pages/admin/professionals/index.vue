<script setup lang="ts">
import type { DeskQueuePage } from '#shared/shopify/professional-desk'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'IKONA Professionals', robots: 'noindex, nofollow' })

const route = useRoute()
const fixture = computed(() => typeof route.query.fixture === 'string' ? route.query.fixture : '')
const loading = computed(() => fixture.value === 'loading')
const { data, error, status } = await useFetch<DeskQueuePage | { status: 'error', message: string }>('/api/admin/professionals', {
  query: computed(() => ({
    fixture: fixture.value === 'loading' ? undefined : fixture.value || undefined,
    status: route.query.status,
    q: route.query.q,
    page: route.query.page,
  })),
  immediate: !loading.value,
})

const queue = computed(() => data.value && 'records' in data.value ? data.value : null)
const failure = computed(() => error.value ? 'The application queue could not be read.' : data.value && 'message' in data.value && !('records' in data.value) ? data.value.message : null)

function openCustomer(customerNumber: string) {
  if (/^\d{1,20}$/.test(customerNumber)) {
    void navigateTo(`/admin/professionals/${customerNumber}`)
  }
}
</script>

<template>
  <p v-if="loading || status === 'pending'" class="ikona-desk__main" role="status">Loading applications.</p>
  <section v-else-if="failure" class="ikona-desk__main" role="alert">
    <p class="ikona-desk__notice ikona-desk__notice--critical">{{ failure }}</p>
  </section>
  <ProfessionalDeskQueue v-else-if="queue" :queue="queue" @open="openCustomer" />
</template>
