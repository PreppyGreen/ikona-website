<script setup lang="ts">
const config = useRuntimeConfig()
const accountDevUi = config.public.environment !== 'production' && String(config.public.accountDevUi) === 'true'
if (!accountDevUi) {
  throw createError({ statusCode: 404, statusMessage: 'Not found' })
}

interface AccountStatus {
  status: string
  customer?: {
    label: string
    firstName: string | null
    lastName: string | null
    email: string | null
    addressCount: number
    orderCount: number
  }
  expiresAt?: string
  expiresInSeconds?: number
  refreshAvailable?: boolean
  cookies?: { name: string, bytes: number, withinBrowserLimit: boolean }[]
  headerBytes?: number
  headerLimit?: number
  withinHeaderBudget?: boolean
}

const status = ref<AccountStatus | null>(null)
const message = ref('')
const requestFetch = useRequestFetch()

async function loadStatus() {
  message.value = ''
  try {
    status.value = await requestFetch<AccountStatus>('/account/dev-status')
  }
  catch (error: unknown) {
    const statusCode = typeof error === 'object' && error !== null && 'statusCode' in error
      ? Number((error as { statusCode: unknown }).statusCode)
      : 0
    if (statusCode === 401) {
      status.value = { status: 'signed-out' }
      return
    }
    message.value = 'The account status could not be read.'
  }
}

async function refreshSession() {
  message.value = ''
  try {
    await $fetch('/account/refresh')
    await loadStatus()
    message.value = 'Shopify issued a replacement access token.'
  }
  catch {
    message.value = 'Shopify did not refresh the session.'
  }
}

await loadStatus()
</script>

<template>
  <article class="mx-auto max-w-3xl px-4 py-16 md:px-8">
    <p class="text-xs tracking-[0.2em] text-muted uppercase">Development only</p>
    <h1 class="mt-4 font-serif text-4xl text-espresso">Customer account check</h1>
    <p class="mt-4 max-w-2xl leading-7">
      This page checks Shopify customer sign-in on the development store. It is not the IKONA account design, and it is unavailable in production.
    </p>
    <div class="mt-8 flex flex-col gap-3 sm:flex-row">
      <a class="inline-flex min-h-11 items-center justify-center bg-burgundy px-6 text-sm text-ivory" href="/account/login?return=/account/dev">Sign in</a>
      <button class="inline-flex min-h-11 items-center justify-center border border-espresso px-6 text-sm" type="button" @click="refreshSession">Refresh session</button>
      <a class="inline-flex min-h-11 items-center justify-center border border-espresso px-6 text-sm" href="/account/logout">Sign out</a>
    </div>
    <p v-if="message" class="mt-6 text-sm">{{ message }}</p>
    <dl v-if="status" class="mt-8 grid gap-4 border border-line p-6">
      <div>
        <dt class="text-xs tracking-wide text-muted uppercase">Status</dt>
        <dd class="mt-1">{{ status.status === 'signed-in' ? 'Signed in' : 'Signed out' }}</dd>
      </div>
      <div>
        <dt class="text-xs tracking-wide text-muted uppercase">Name</dt>
        <dd class="mt-1">{{ [status.customer?.firstName, status.customer?.lastName].filter(Boolean).join(' ') || 'Not available' }}</dd>
      </div>
      <div>
        <dt class="text-xs tracking-wide text-muted uppercase">Email</dt>
        <dd class="mt-1">{{ status.customer?.email || 'Not available' }}</dd>
      </div>
      <div>
        <dt class="text-xs tracking-wide text-muted uppercase">Customer</dt>
        <dd class="mt-1">{{ status.customer?.label || 'Not available' }}</dd>
      </div>
      <div>
        <dt class="text-xs tracking-wide text-muted uppercase">Addresses</dt>
        <dd class="mt-1">{{ status.customer ? status.customer.addressCount : 'Not available' }}</dd>
      </div>
      <div>
        <dt class="text-xs tracking-wide text-muted uppercase">Orders</dt>
        <dd class="mt-1">{{ status.customer ? status.customer.orderCount : 'Not available' }}</dd>
      </div>
      <div>
        <dt class="text-xs tracking-wide text-muted uppercase">Access expiry</dt>
        <dd class="mt-1">{{ status.expiresAt || 'No session' }}<span v-if="status.expiresInSeconds !== undefined"> ({{ status.expiresInSeconds }} seconds)</span></dd>
      </div>
      <div>
        <dt class="text-xs tracking-wide text-muted uppercase">Refresh token</dt>
        <dd class="mt-1">{{ status.refreshAvailable ? 'Present' : 'Not present' }}</dd>
      </div>
      <div>
        <dt class="text-xs tracking-wide text-muted uppercase">Cookie header</dt>
        <dd class="mt-1">{{ status.headerBytes ?? 0 }} / {{ status.headerLimit ?? 0 }} bytes. {{ status.withinHeaderBudget === false ? 'Over the API Gateway budget.' : 'Within the API Gateway budget.' }}</dd>
      </div>
    </dl>
    <ul v-if="status?.cookies?.length" class="mt-4 text-sm leading-7">
      <li v-for="cookie in status.cookies" :key="cookie.name">{{ cookie.name }}: {{ cookie.bytes }} bytes{{ cookie.withinBrowserLimit ? '' : ', over the browser limit' }}</li>
    </ul>
  </article>
</template>
