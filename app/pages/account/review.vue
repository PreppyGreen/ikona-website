<script setup lang="ts">
import type { PublicOrderSummary } from '#shared/shopify/account-view'

const config = useRuntimeConfig()
const accountDevUi = config.public.environment !== 'production' && String(config.public.accountDevUi) === 'true'
if (!accountDevUi) {
  throw createError({ statusCode: 404, statusMessage: 'Not found' })
}

useSeoMeta({ title: 'Account fixture', robots: 'noindex, nofollow, noarchive' })

const route = useRoute()
const view = computed(() => typeof route.query.view === 'string' ? route.query.view : 'orders')

const orders: PublicOrderSummary[] = [
  { id: '1001', name: 'Order #1001', date: '1 Dec 2026', status: 'Preparing your order', total: '£375.00', currencyCode: 'GBP' },
  { id: '1000', name: 'Order #1000', date: '12 Nov 2026', status: 'Dispatched', total: '£750.00', currencyCode: 'GBP' },
]

const longName = 'Alexandra-Montague Worthington'
const longEmail = 'alexandra.montague-worthington@ikonahair.example'
const dialog = computed(() => view.value === 'dialog' || view.value === 'default-dialog')
</script>

<template>
  <AccountShell>
    <template #heading>
      <p class="ikona-caption text-burgundy">Test fixture. This is not a live order or address.</p>
      <h1 class="ikona-h1 mt-3 text-espresso">My account</h1>
      <p class="ikona-account-welcome ikona-body mt-3 text-ink-soft">Welcome back, Alexandra-Montague.</p>
    </template>
    <div class="ikona-account-stack" data-account-ready="true" data-account-fixture="true">
      <section v-if="view === 'details'" class="ikona-account-panel" aria-labelledby="fixture-details">
        <div class="ikona-account-panel-head">
          <h2 id="fixture-details" class="ikona-h3 text-espresso">Personal details</h2>
          <span class="ikona-button ikona-button-text">Edit details</span>
        </div>
        <dl class="ikona-account-details">
          <div>
            <dt>First name</dt>
            <dd>{{ longName }}</dd>
          </div>
          <div>
            <dt>Last name</dt>
            <dd>{{ longName }}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{{ longEmail }}</dd>
          </div>
          <div>
            <dt>Telephone</dt>
            <dd>Not provided</dd>
          </div>
        </dl>
      </section>

      <section v-else-if="view === 'addresses' || view === 'dialog' || view === 'default-dialog'" class="ikona-account-cards">
        <article class="ikona-account-panel ikona-account-card">
          <p class="ikona-caption text-burgundy">Default delivery address</p>
          <p class="ikona-account-value ikona-body mt-1">Alexandra-Montague Worthington</p>
          <p class="ikona-account-value ikona-body mt-1">The Long Gallery, 18 Champagne Mews</p>
          <p class="ikona-account-value ikona-body mt-1">London</p>
          <p class="ikona-account-value ikona-body mt-1">SW1A 1AA</p>
          <p class="ikona-account-value ikona-body mt-1">United Kingdom</p>
          <div class="ikona-account-actions mt-4">
            <span class="ikona-button ikona-button-text">Edit</span>
            <span class="ikona-button ikona-button-text">Remove</span>
          </div>
        </article>
        <article class="ikona-account-panel ikona-account-card">
          <p class="ikona-account-value ikona-body mt-1">Alexandra-Montague Worthington</p>
          <p class="ikona-account-value ikona-body mt-1">2 Test Lane</p>
          <p class="ikona-account-value ikona-body mt-1">London</p>
          <p class="ikona-account-value ikona-body mt-1">SW1A 2AA</p>
          <p class="ikona-account-value ikona-body mt-1">United Kingdom</p>
          <div class="ikona-account-actions mt-4">
            <span class="ikona-button ikona-button-text">Edit</span>
            <span class="ikona-button ikona-button-text">Set as default</span>
            <span class="ikona-button ikona-button-text">Remove</span>
          </div>
        </article>
      </section>

      <section v-else class="ikona-account-panel">
        <h2 class="ikona-h3 text-espresso">Orders</h2>
        <ul class="ikona-account-list">
          <li v-for="order in orders" :key="order.id">
            <AccountOrderLink :order="order" />
          </li>
        </ul>
      </section>
    </div>
    <IkonaDialog :open="dialog" title="Remove this address?" @close="navigateTo('/account/review?view=addresses')">
      <p v-if="view === 'default-dialog'">This is the default delivery address. Add another address and set it as the default before removing this one.</p>
      <p v-else>2 Test Lane will be removed from this account.</p>
      <template v-if="view !== 'default-dialog'" #actions>
        <span class="ikona-button ikona-button-outline">Cancel</span>
        <span class="ikona-button ikona-button-burgundy">Remove address</span>
      </template>
    </IkonaDialog>
  </AccountShell>
</template>
