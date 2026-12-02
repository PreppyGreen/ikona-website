<script setup lang="ts">
import type { DeskDetail } from '#shared/shopify/professional-desk'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Professional application', robots: 'noindex, nofollow' })

const route = useRoute()
const fixture = computed(() => typeof route.query.fixture === 'string' ? route.query.fixture : '')
const loading = computed(() => fixture.value === 'loading')
const { data, error, status } = await useFetch<DeskDetail | { status: 'error', message: string }>(() => `/api/admin/professionals/${route.params.customerId}`, {
  query: computed(() => ({ fixture: fixture.value === 'loading' ? undefined : fixture.value || undefined })),
  immediate: !loading.value,
})

const detail = computed(() => data.value && 'customerNumber' in data.value ? data.value : null)
const failure = computed(() => error.value ? 'The application could not be read.' : data.value && 'message' in data.value ? data.value.message : null)
</script>

<template>
  <p v-if="loading || status === 'pending'" class="ikona-desk__main" role="status">Loading the application.</p>
  <section v-else-if="failure" class="ikona-desk__main" role="alert">
    <p class="ikona-desk__notice ikona-desk__notice--critical">{{ failure }}</p>
    <p><NuxtLink to="/admin/professionals">Back to applications</NuxtLink></p>
  </section>
  <ProfessionalDeskDetail v-else-if="detail" :detail="detail" />
</template>
