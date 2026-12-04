<script setup lang="ts">
import type { PublicOrder } from '#shared/shopify/account-view'
import { displayAmount } from '#shared/shopify/account-view'

const route = useRoute()
const id = computed(() => typeof route.params.id === 'string' ? route.params.id : '')
const requestFetch = useRequestFetch()
const { data, error, status, refresh } = await useAccountData(`customer-order-${id.value}`, () => requestFetch<{ order: PublicOrder }>(`/api/account/orders/${encodeURIComponent(id.value)}`))

if (accountStatus(error.value) === 404) {
  throw createError({ statusCode: 404, statusMessage: 'Not found' })
}

const order = computed(() => data.value?.order ?? null)
const pending = computed(() => !data.value && (status.value === 'pending' || status.value === 'idle'))

useSeoMeta({ title: () => order.value?.name || 'Order', robots: 'noindex, nofollow, noarchive' })
</script>

<template>
  <AccountShell>
    <template #heading>
      <p class="ikona-caption text-ink-soft"><a class="ikona-text-link" href="/account/orders">Orders</a></p>
      <h1 class="ikona-h1 mt-3 text-espresso">{{ order?.name || 'Order' }}</h1>
    </template>
    <AccountState :pending="pending" :error="error" label="This order" @retry="refresh()">
      <div v-if="order" class="ikona-account-stack" data-account-ready="true">
        <section class="ikona-account-panel">
          <p class="ikona-small text-ink-soft">{{ order.date }}</p>
          <p class="ikona-body mt-2">{{ order.status }}</p>
          <p class="ikona-price mt-4 text-espresso">{{ displayAmount(order.total, order.currencyCode) }}</p>
        </section>
        <section class="ikona-account-panel" aria-labelledby="purchased-products">
          <h2 id="purchased-products" class="ikona-h3 text-espresso">Purchased products</h2>
          <ul class="ikona-account-list mt-6">
            <li v-for="line in order.lines" :key="line.id" class="ikona-account-line">
              <p class="ikona-body text-espresso">{{ line.title }}</p>
              <p v-if="line.shade" class="ikona-small mt-1 text-ink-soft">Shade {{ line.shade }}</p>
              <p v-if="line.length" class="ikona-small mt-1 text-ink-soft">Length {{ line.length }}</p>
              <p class="ikona-small mt-1 text-ink-soft">Quantity {{ line.quantity }}</p>
              <p v-if="line.total" class="ikona-price mt-2 text-espresso">{{ displayAmount(line.total, line.currencyCode) }}</p>
            </li>
          </ul>
          <p v-if="order.lines.length === 0" class="ikona-body mt-6 text-ink-soft">No products are listed for this order.</p>
          <p v-if="order.linesTruncated" class="ikona-caption mt-4 text-ink-soft">Some products are not shown on this page.</p>
        </section>
        <section class="ikona-account-panel" aria-labelledby="order-delivery">
          <h2 id="order-delivery" class="ikona-h3 text-espresso">Delivery</h2>
          <p v-for="line in order.delivery" :key="line" class="ikona-body mt-2">{{ line }}</p>
          <p v-if="order.delivery.length === 0" class="ikona-body mt-4 text-ink-soft">No delivery address is available.</p>
        </section>
        <section class="ikona-account-panel" aria-labelledby="order-fulfilment">
          <h2 id="order-fulfilment" class="ikona-h3 text-espresso">Delivery updates</h2>
          <div v-for="(item, index) in order.fulfilment" :key="`${item.status}-${index}`" class="mt-4">
            <p class="ikona-body">{{ item.status }}</p>
            <p v-if="item.detail" class="ikona-small mt-1 text-ink-soft">{{ item.detail }}</p>
            <p v-if="item.tracking" class="ikona-small mt-1 text-ink-soft">
              <a v-if="item.trackingUrl" class="ikona-text-link" :href="item.trackingUrl" rel="noopener noreferrer">{{ item.tracking }}</a>
              <template v-else>{{ item.tracking }}</template>
            </p>
          </div>
          <p v-if="order.fulfilment.length === 0" class="ikona-body mt-4 text-ink-soft">No delivery update is available yet.</p>
          <p v-if="order.fulfilmentTruncated" class="ikona-caption mt-4 text-ink-soft">Some delivery updates are not shown on this page.</p>
        </section>
        <section class="ikona-account-panel" aria-labelledby="order-totals">
          <h2 id="order-totals" class="ikona-h3 text-espresso">Totals</h2>
          <dl class="ikona-account-details">
            <div v-if="order.subtotal">
              <dt>Subtotal</dt>
              <dd>{{ displayAmount(order.subtotal, order.currencyCode) }}</dd>
            </div>
            <div v-if="order.shipping">
              <dt>Delivery</dt>
              <dd>{{ displayAmount(order.shipping, order.currencyCode) }}</dd>
            </div>
            <div v-if="order.tax">
              <dt>Tax</dt>
              <dd>{{ displayAmount(order.tax, order.currencyCode) }}</dd>
            </div>
            <div>
              <dt>Total</dt>
              <dd>{{ displayAmount(order.total, order.currencyCode) }}</dd>
            </div>
          </dl>
        </section>
      </div>
    </AccountState>
  </AccountShell>
</template>
