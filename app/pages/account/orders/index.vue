<script setup lang="ts">
import type { PublicOrderPage } from '#shared/shopify/account-view'

useSeoMeta({ title: 'Orders', robots: 'noindex, nofollow, noarchive' })

const requestFetch = useRequestFetch()
const { data, error, status, refresh } = await useAccountData('customer-orders', () => requestFetch<PublicOrderPage>('/api/account/orders'))
const pending = computed(() => !data.value && (status.value === 'pending' || status.value === 'idle'))
const orders = ref<PublicOrderPage['orders']>([])
const cursor = ref<string | null>(null)
const hasMore = ref(false)
const loadingMore = ref(false)
const moreError = ref(false)

watch(data, (value) => {
  if (!value) {
    return
  }
  orders.value = value.orders
  cursor.value = value.cursor
  hasMore.value = value.hasMore
}, { immediate: true })

async function more() {
  if (!cursor.value || loadingMore.value) {
    return
  }
  loadingMore.value = true
  moreError.value = false
  try {
    const page = await requestFetch<PublicOrderPage>(`/api/account/orders?cursor=${encodeURIComponent(cursor.value)}`)
    orders.value = [...orders.value, ...page.orders]
    cursor.value = page.cursor
    hasMore.value = page.hasMore
  }
  catch (cause) {
    if (accountStatus(cause) === 401) {
      await navigateTo('/account/login?return=%2Faccount%2Forders', { redirectCode: 302 })
      return
    }
    moreError.value = true
  }
  finally {
    loadingMore.value = false
  }
}
</script>

<template>
  <AccountShell>
    <template #heading>
      <h1 class="ikona-h1 text-espresso">Orders</h1>
    </template>
    <AccountState :pending="pending" :error="error" label="Orders" @retry="refresh()">
      <div data-account-ready="true">
        <section v-if="orders.length === 0" class="ikona-account-panel">
          <AccountOrderEmpty />
        </section>
        <div v-else>
          <ul class="ikona-account-list">
            <li v-for="order in orders" :key="order.id">
              <AccountOrderLink :order="order" />
            </li>
          </ul>
          <IkonaNotice v-if="moreError" class="mt-6" tone="error">The next orders could not be read. Try again.</IkonaNotice>
          <IkonaButton v-if="hasMore" class="mt-6" variant="outline" :loading="loadingMore" :disabled="loadingMore" @click="more">Next orders</IkonaButton>
        </div>
      </div>
    </AccountState>
  </AccountShell>
</template>
