<script setup lang="ts">
import type { DeskDetail } from '#shared/shopify/professional-desk'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'IKONA Professionals customer block', robots: 'noindex, nofollow, noarchive' })

const route = useRoute()
const fixture = computed(() => typeof route.query.fixture === 'string' ? route.query.fixture : 'missing-review')
const { data, error, status, refresh } = await useFetch<DeskDetail | { status: 'error', message: string }>('/api/admin/professionals/90000001', {
  query: computed(() => ({ fixture: fixture.value })),
})
const detail = computed(() => data.value && 'customerNumber' in data.value ? data.value : null)
</script>

<template>
  <ClientOnly>
  <div class="ikona-desk__main">
    <s-banner tone="info">
      <s-paragraph>Local preview of the customer-details block. This is not a Shopify Admin session.</s-paragraph>
    </s-banner>
    <p v-if="status === 'pending'" role="status">Loading the customer block.</p>
    <div v-else-if="error || !detail" role="alert">
      <s-banner tone="critical" heading="The customer block could not be read">
        <!-- eslint-disable-next-line vue/no-deprecated-slot-attribute -->
        <s-button slot="secondary-actions" type="button" variant="secondary" @click="refresh()">Try again</s-button>
      </s-banner>
    </div>
    <ProfessionalDeskDetail v-else :detail="detail" compact />
  </div>
  </ClientOnly>
</template>
