<script setup lang="ts">
import { formatDeskTimestamp, type DeskQueuePage } from '#shared/shopify/professional-desk'

defineProps<{ queue: DeskQueuePage }>()
const emit = defineEmits<{ open: [customerNumber: string] }>()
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
</script>

<template>
  <div class="ikona-desk__main">
    <p v-if="queue.label" class="ikona-desk__notice">{{ queue.label }}</p>
    <h1 class="ikona-desk__heading">Professional applications</h1>
    <p class="ikona-desk__lede">Find and read an application. Decision actions are not available in this version.</p>
    <div v-if="queue.counts" class="ikona-desk__counts">
      <NuxtLink
        v-for="status in (['pending', 'approved', 'declined', 'suspended'] as const)"
        :key="status"
        class="ikona-desk__count ikona-desk__card"
        :to="href(status)"
        :aria-current="queue.filter === status ? 'true' : undefined"
      >
        <span>{{ status === 'pending' ? 'Pending review' : status[0]!.toUpperCase() + status.slice(1) }}</span>
        <strong>{{ queue.counts[status] }}</strong>
      </NuxtLink>
    </div>
    <form class="ikona-desk__toolbar" method="get" action="/admin/professionals">
      <input v-if="route.query.fixture" type="hidden" name="fixture" :value="route.query.fixture">
      <label class="ikona-desk__field">
        <span>Status</span>
        <select name="status" :value="queue.filter">
          <option v-for="[value, label] in filters" :key="value" :value="value">{{ label }}</option>
        </select>
      </label>
      <label class="ikona-desk__field">
        <span>Search</span>
        <input name="q" type="search" :value="queue.search" placeholder="Name, business, or email">
      </label>
      <button type="submit">Search</button>
    </form>
    <section v-if="queue.source === 'index-not-provisioned'" class="ikona-desk__panel" aria-labelledby="index-gap">
      <h2 id="index-gap">The queue index is not provisioned</h2>
      <p>Shopify customer search does not filter the application metafield. This page does not scan every customer. Applications stay readable one at a time, including an application that has no review record.</p>
      <form class="ikona-desk__toolbar" @submit.prevent="emit('open', number)">
        <label class="ikona-desk__field">
          <span>Shopify customer number</span>
          <input v-model="number" inputmode="numeric" autocomplete="off" required pattern="[0-9]{1,20}">
        </label>
        <button type="submit">Open application</button>
      </form>
    </section>
    <section v-else class="ikona-desk__card">
      <p v-if="queue.records.length === 0">No applications match this filter.</p>
      <table v-else class="ikona-desk__table">
        <thead>
          <tr>
            <th>Applicant</th>
            <th>Business</th>
            <th>Email</th>
            <th>Submitted</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="record in queue.records" :key="record.customerNumber">
            <td><NuxtLink :to="`/admin/professionals/${record.customerNumber}?fixture=missing-review`">{{ record.applicantName }}</NuxtLink></td>
            <td>{{ record.businessName }}</td>
            <td>{{ record.email }}</td>
            <td>{{ formatDeskTimestamp(record.submittedAt) }}</td>
            <td><span class="ikona-desk__status" :class="`ikona-desk__status--${record.status}`">{{ record.status }}</span></td>
          </tr>
        </tbody>
      </table>
      <div v-if="queue.pageCount > 1" class="ikona-desk__pager">
        <NuxtLink v-if="queue.page > 1" :to="href(queue.filter, queue.page - 1)">Previous</NuxtLink>
        <span v-else>Previous</span>
        <span>Page {{ queue.page }} of {{ queue.pageCount }}</span>
        <NuxtLink v-if="queue.page < queue.pageCount" :to="href(queue.filter, queue.page + 1)">Next</NuxtLink>
        <span v-else>Next</span>
      </div>
    </section>
  </div>
</template>
