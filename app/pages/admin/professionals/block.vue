<script setup lang="ts">
import type { DeskDetail } from '#shared/shopify/professional-desk'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'IKONA Professionals customer block', robots: 'noindex, nofollow' })

const route = useRoute()
const fixture = computed(() => typeof route.query.fixture === 'string' ? route.query.fixture : 'missing-review')
const { data, error, status } = await useFetch<DeskDetail | { status: 'error', message: string }>('/api/admin/professionals/90000001', {
  query: computed(() => ({ fixture: fixture.value })),
})
const detail = computed(() => data.value && 'customerNumber' in data.value ? data.value : null)
</script>

<template>
  <div class="ikona-desk__main">
    <p class="ikona-desk__notice">Local preview of the customer-details block. The Shopify extension has not been installed.</p>
    <p v-if="status === 'pending'" role="status">Loading the customer block.</p>
    <p v-else-if="error || !detail" class="ikona-desk__notice ikona-desk__notice--critical" role="alert">The customer block could not be read.</p>
    <ProfessionalDeskDetail v-else :detail="detail" compact />
  </div>
</template>
