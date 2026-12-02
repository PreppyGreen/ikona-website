<script setup lang="ts">
import { deskStatusLabel, deskStatusTone, formatDeskTimestamp, type DeskQueuePage, type DeskStatusFilter } from '#shared/shopify/professional-desk'

const props = defineProps<{ queue: DeskQueuePage, refreshing?: boolean }>()
const emit = defineEmits<{ open: [customerNumber: string], refresh: [] }>()
const number = ref('')
const route = useRoute()

const filters = [
  ['pending', 'Pending review'],
  ['approved', 'Approved'],
  ['declined', 'Declined'],
  ['suspended', 'Suspended'],
  ['all', 'All applications'],
] as const

function href(filter: string, page = 1) {
  const params = new URLSearchParams()
  if (typeof route.query.fixture === 'string') {
    params.set('fixture', route.query.fixture)
  }
  params.set('status', filter)
  if (page > 1) {
    params.set('page', String(page))
  }
  const search = typeof route.query.q === 'string' ? route.query.q : ''
  if (search) {
    params.set('q', search)
  }
  return `/admin/professionals?${params.toString()}`
}

function recordHref(customerNumber: string) {
  if (props.queue.source === 'fixture') {
    return `/admin/professionals/${customerNumber}?fixture=missing-review`
  }
  return `/admin/professionals/${customerNumber}`
}

function cursorHref(cursor: string) {
  const params = new URLSearchParams(href(props.queue.filter).split('?')[1] ?? '')
  params.set('after', cursor)
  return `/admin/professionals?${params.toString()}`
}

function countFor(status: DeskStatusFilter): number | null {
  if (!props.queue.counts) {
    return null
  }
  if (status === 'all') {
    return props.queue.counts.pending + props.queue.counts.approved + props.queue.counts.declined + props.queue.counts.suspended
  }
  return props.queue.counts[status]
}

function filterText(status: DeskStatusFilter, label: string) {
  const count = countFor(status)
  return count === null ? label : `${label} (${count})`
}

function setCustomerNumber(event: Event) {
  const target = event.target as { value?: string } | null
  number.value = target?.value ?? ''
}

function emptyCopy() {
  if (props.queue.search) {
    return `No applications match “${props.queue.search}”.`
  }
  if (props.queue.filter === 'all') {
    return 'No applications are in the queue.'
  }
  return `No applications are ${deskStatusLabel(props.queue.filter).toLowerCase()}.`
}

const showPager = computed(() => props.queue.records.length > 0 && (props.queue.pageCount > 1 || Boolean(props.queue.nextCursor) || typeof route.query.after === 'string'))
</script>

<template>
  <div class="ikona-desk__main">
    <s-banner v-if="props.queue.label" tone="info">
      <s-paragraph>{{ queue.label }}</s-paragraph>
    </s-banner>
    <h1 class="ikona-desk__heading">Professional applications</h1>
    <p class="ikona-desk__lede">Find and read an application. Decision actions are not available in this version.</p>
    <div class="ikona-desk__meta">
      <s-button type="button" variant="secondary" :disabled="refreshing" @click="emit('refresh')">Refresh</s-button>
      <span>Last updated {{ formatDeskTimestamp(queue.refreshedAt) }}</span>
      <span>25 per page</span>
    </div>
    <nav class="ikona-desk__filters" aria-label="Application status">
      <s-button
        v-for="[value, label] in filters"
        :key="value"
        :href="href(value)"
        :variant="queue.filter === value ? 'primary' : 'secondary'"
        :aria-current="queue.filter === value ? 'true' : undefined"
      >
        {{ filterText(value, label) }}
      </s-button>
    </nav>
    <form class="ikona-desk__toolbar" method="get" action="/admin/professionals">
      <input v-if="route.query.fixture" type="hidden" name="fixture" :value="route.query.fixture">
      <input type="hidden" name="status" :value="queue.filter">
      <s-search-field
        class="ikona-desk__search"
        name="q"
        label="Search"
        placeholder="Name, business or email"
        :value="queue.search"
      />
      <s-button type="submit" variant="primary">Search</s-button>
    </form>
    <section v-if="queue.source === 'index-not-provisioned'" class="ikona-desk__panel" aria-labelledby="index-gap">
      <h2 id="index-gap">The application list is not available yet</h2>
      <p>Applications cannot be listed until the review index exists. This page does not scan every customer, and it does not treat a missing list as zero applications. Open one application with its Shopify customer number.</p>
      <form class="ikona-desk__toolbar" @submit.prevent="emit('open', number)">
        <s-text-field
          label="Shopify customer number"
          name="customer"
          :value="number"
          input-mode="numeric"
          autocomplete="off"
          required
          @input="setCustomerNumber"
        />
        <s-button type="submit" variant="primary">Open application</s-button>
      </form>
    </section>
    <section v-else class="ikona-desk__card ikona-desk__queue">
      <s-section v-if="queue.records.length === 0" heading="No applications">
        <s-paragraph>{{ emptyCopy() }}</s-paragraph>
        <s-paragraph v-if="queue.filter !== 'all'">
          <NuxtLink :to="href('all')">Show all applications</NuxtLink>
        </s-paragraph>
      </s-section>
      <s-section v-else padding="none">
        <s-table>
          <s-table-header-row>
            <s-table-header list-slot="primary">Applicant</s-table-header>
            <s-table-header list-slot="labeled">Business</s-table-header>
            <s-table-header list-slot="labeled">Email</s-table-header>
            <s-table-header list-slot="labeled">Submitted</s-table-header>
            <s-table-header list-slot="inline">Status</s-table-header>
          </s-table-header-row>
          <s-table-body>
            <s-table-row
              v-for="record in queue.records"
              :key="record.customerNumber"
              :click-delegate="`applicant-${record.customerNumber}`"
            >
              <s-table-cell>
                <NuxtLink :id="`applicant-${record.customerNumber}`" :to="recordHref(record.customerNumber)">{{ record.applicantName }}</NuxtLink>
              </s-table-cell>
              <s-table-cell>{{ record.businessName }}</s-table-cell>
              <s-table-cell>{{ record.email }}</s-table-cell>
              <s-table-cell>{{ formatDeskTimestamp(record.submittedAt) }}</s-table-cell>
              <s-table-cell>
                <s-badge :tone="deskStatusTone(record.status)">{{ deskStatusLabel(record.status) }}</s-badge>
              </s-table-cell>
            </s-table-row>
          </s-table-body>
        </s-table>
      </s-section>
      <div v-if="showPager" class="ikona-desk__pager">
        <NuxtLink v-if="queue.page > 1" :to="href(queue.filter, queue.page - 1)">Previous</NuxtLink>
        <NuxtLink v-else-if="route.query.after" :to="href(queue.filter)">Previous</NuxtLink>
        <span v-else>Previous</span>
        <span v-if="queue.source === 'shopify'">25 per page</span>
        <span v-else>Page {{ queue.page }} of {{ queue.pageCount }}</span>
        <NuxtLink v-if="queue.nextCursor" :to="cursorHref(queue.nextCursor)">Next</NuxtLink>
        <NuxtLink v-else-if="queue.page < queue.pageCount" :to="href(queue.filter, queue.page + 1)">Next</NuxtLink>
        <span v-else>Next</span>
      </div>
    </section>
  </div>
</template>
