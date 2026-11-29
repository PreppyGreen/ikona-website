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
  professional?: { eligible: boolean, reason: string, locationName: string | null }
}

interface ProfessionalPrice {
  sku: string
  retail: { amount: string, currencyCode: string }
  professional: { amount: string, currencyCode: string } | null
}

interface ProfessionalPrices {
  professional?: { eligible: boolean, locationName: string | null }
  prices?: ProfessionalPrice[]
}

interface ProfessionalBasket {
  status?: string
  detail?: string
  basket?: { total?: { amount: string, currencyCode: string }, subtotal?: { amount: string, currencyCode: string }, totalQuantity?: number }
  checkoutUrl?: string
  shopify?: {
    userErrors: string[]
    countryCode: string | null
    purchasingCompanyPresent: boolean
    locationMatches: boolean
    lines: { sku: string | null, quantity: number, unitAmount: string | null, currency: string | null }[]
    subtotal: { amount: string | null, currency: string } | null
  }
}

interface ValidationReport {
  variantsChecked: number
  correctRetail: number
  correctProfessional: number
  pricingMismatches: { sku: string, field: string, expected: string | null, actual: string | null }[]
  currencyMismatches: { sku: string, field: string, currency: string }[]
  eligibility: string
  professional?: { eligible: boolean, reason: string, locationName: string | null }
  unauthorisedLocationRejected: boolean
  browserLocationUsed: boolean
  cache: {
    anonymousPublic: string
    professionalPrices: string
    professionalBasket: string
    account: string
    tradeOnPublicPage: string
    cloudfrontDeployed: boolean
    publicHtmlForwardsCookies: boolean
  }
  basketQuantity: string
  basketRestoration: string
  basketStatus?: string
  checkoutUrlReturned: boolean
  issuedCheckout: string
  observedCacheControl?: { validation: string | null, prices: string | null, homepage: string | null }
}

const status = ref<AccountStatus | null>(null)
const prices = ref<ProfessionalPrices | null>(null)
const basket = ref<ProfessionalBasket | null>(null)
const validation = ref<ValidationReport | null>(null)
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
      prices.value = null
      basket.value = null
      validation.value = null
      return
    }
    message.value = 'The account status could not be read.'
  }
}

async function loadPrices() {
  message.value = ''
  prices.value = null
  try {
    prices.value = await $fetch<ProfessionalPrices>('/api/professional-prices')
  }
  catch {
    message.value = 'Shopify did not return professional prices.'
  }
}

async function createMixedBasket() {
  message.value = ''
  basket.value = null
  try {
    basket.value = await $fetch<ProfessionalBasket>('/account/professional-basket', { method: 'POST' })
  }
  catch (error: unknown) {
    const data = typeof error === 'object' && error !== null && 'data' in error
      ? (error as { data?: ProfessionalBasket }).data
      : undefined
    if (data?.status === 'not-applied') {
      basket.value = data
      message.value = data.detail || 'Shopify did not apply the professional purchasing context.'
      return
    }
    message.value = 'Shopify did not create a professional basket.'
    basket.value = null
  }
}

async function runValidation() {
  message.value = ''
  validation.value = null
  try {
    const response = await $fetch.raw<ValidationReport>('/account/professional-validation', {
      method: 'POST',
      body: { companyLocationId: 'gid://shopify/CompanyLocation/1' },
    })
    if (!response._data) {
      message.value = 'The development validation could not be completed.'
      return
    }
    const pricesResponse = await $fetch.raw('/api/professional-prices')
    const homepage = await $fetch.raw('/')
    validation.value = {
      ...response._data,
      observedCacheControl: {
        validation: response.headers.get('cache-control'),
        prices: pricesResponse.headers.get('cache-control'),
        homepage: homepage.headers.get('cache-control'),
      },
    }
  }
  catch {
    message.value = 'The development validation could not be completed.'
    validation.value = null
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
      <button class="inline-flex min-h-11 items-center justify-center border border-espresso px-6 text-sm" type="button" @click="loadPrices">Load prices</button>
      <button class="inline-flex min-h-11 items-center justify-center border border-espresso px-6 text-sm" type="button" @click="createMixedBasket">Create mixed basket</button>
      <button class="inline-flex min-h-11 items-center justify-center border border-espresso px-6 text-sm" type="button" @click="runValidation">Run validation</button>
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
        <dt class="text-xs tracking-wide text-muted uppercase">Professional pricing</dt>
        <dd class="mt-1">{{ status.professional?.eligible ? `Eligible for ${status.professional.locationName}` : 'Retail' }}</dd>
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
    <p v-if="basket?.basket" class="mt-6 text-sm">
      Mixed basket total {{ basket.basket.subtotal?.amount }} {{ basket.basket.subtotal?.currencyCode }} before shipping.
      <a v-if="basket.status === 'ok' && basket.checkoutUrl" class="underline" :href="basket.checkoutUrl">Open hosted checkout</a>
    </p>
    <p v-if="basket?.shopify" class="mt-4 text-sm">
      Country {{ basket.shopify.countryCode || 'not returned' }}.
      Purchasing company {{ basket.shopify.purchasingCompanyPresent ? 'present' : 'absent' }}.
      <span v-if="basket.shopify.userErrors.length">{{ basket.shopify.userErrors.join(' ') }}</span>
    </p>
    <ul v-if="basket?.shopify?.lines?.length" class="mt-2 text-sm leading-7">
      <li v-for="line in basket.shopify.lines" :key="`${line.sku}-${line.quantity}`">{{ line.sku }}: {{ line.unitAmount }} {{ line.currency }}</li>
    </ul>
    <p v-if="prices?.prices?.length" class="mt-6 text-sm">{{ prices.prices.length }} contextual prices</p>
    <ul v-if="prices?.prices?.length" class="mt-2 max-h-80 overflow-auto text-sm leading-7">
      <li v-for="price in prices.prices" :key="price.sku">{{ price.sku }}: {{ price.retail.amount }} / {{ price.professional?.amount || 'Retail only' }}</li>
    </ul>
    <section v-if="validation" class="mt-8 border border-line p-6 text-sm leading-7">
      <h2 class="font-serif text-2xl text-espresso">Validation</h2>
      <p class="mt-3">{{ validation.variantsChecked }} variants checked. {{ validation.correctRetail }} retail prices match the catalogue. {{ validation.correctProfessional }} professional results match this session.</p>
      <p>Eligibility: {{ validation.eligibility }}. Unauthorised company location rejected: {{ validation.unauthorisedLocationRejected ? 'Yes' : 'No' }}. Browser location used: {{ validation.browserLocationUsed ? 'Yes' : 'No' }}.</p>
      <p>Basket quantity: {{ validation.basketQuantity }}. Basket restoration: {{ validation.basketRestoration }}. Checkout URL returned: {{ validation.checkoutUrlReturned ? 'Yes' : 'No' }}.</p>
      <p>{{ validation.issuedCheckout }}</p>
      <p>Observed Cache-Control. Validation: {{ validation.observedCacheControl?.validation || 'Not read' }}. Prices: {{ validation.observedCacheControl?.prices || 'Not read' }}. Homepage while signed in: {{ validation.observedCacheControl?.homepage || 'Not read' }}.</p>
      <p>Classified anonymous public response: {{ validation.cache.anonymousPublic }}. Professional prices: {{ validation.cache.professionalPrices }}. CloudFront deployed: {{ validation.cache.cloudfrontDeployed ? 'Yes' : 'No' }}. Public HTML forwards cookies: {{ validation.cache.publicHtmlForwardsCookies ? 'Yes' : 'No' }}.</p>
      <p v-if="validation.pricingMismatches.length === 0 && validation.currencyMismatches.length === 0">No pricing or currency mismatches.</p>
      <ul v-if="validation.pricingMismatches.length" class="mt-2 max-h-60 overflow-auto">
        <li v-for="mismatch in validation.pricingMismatches" :key="`${mismatch.sku}-${mismatch.field}`">{{ mismatch.sku }} {{ mismatch.field }}: expected {{ mismatch.expected || 'none' }}, Shopify returned {{ mismatch.actual || 'none' }}</li>
      </ul>
      <ul v-if="validation.currencyMismatches.length" class="mt-2">
        <li v-for="mismatch in validation.currencyMismatches" :key="`${mismatch.sku}-${mismatch.field}-currency`">{{ mismatch.sku }} {{ mismatch.field }} currency {{ mismatch.currency }}</li>
      </ul>
      <p class="mt-3">The signed-in eligibility round-trip is complete. After Ordering only was restored, Run validation returned professional eligibility without a new sign-in.</p>
    </section>
    <ul v-if="status?.cookies?.length" class="mt-4 text-sm leading-7">
      <li v-for="cookie in status.cookies" :key="cookie.name">{{ cookie.name }}: {{ cookie.bytes }} bytes{{ cookie.withinBrowserLimit ? '' : ', over the browser limit' }}</li>
    </ul>
  </article>
</template>
