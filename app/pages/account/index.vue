<script setup lang="ts">
import type { PublicAccount } from '#shared/shopify/account-view'

useSeoMeta({ title: 'My account', robots: 'noindex, nofollow' })

interface AccountResponse {
  account: PublicAccount
}

const requestFetch = useRequestFetch()
const { data, error, status, refresh } = await useAccountData('customer-account', () => requestFetch<AccountResponse>('/api/account'))
const pending = computed(() => !data.value && (status.value === 'pending' || status.value === 'idle'))
const account = ref<PublicAccount | null>(null)
watch(data, (value) => {
  if (value?.account) {
    account.value = value.account
  }
}, { immediate: true })
const editing = ref(false)
const saving = ref(false)
const notice = ref('')
const fields = ref<Record<string, string>>({})
const firstName = ref('')
const lastName = ref('')

watch(account, (value) => {
  if (value && !editing.value) {
    firstName.value = value.firstName
    lastName.value = value.lastName
  }
}, { immediate: true })

function edit() {
  if (!account.value) {
    return
  }
  firstName.value = account.value.firstName
  lastName.value = account.value.lastName
  fields.value = {}
  notice.value = ''
  editing.value = true
}

function cancel() {
  editing.value = false
  fields.value = {}
  if (account.value) {
    firstName.value = account.value.firstName
    lastName.value = account.value.lastName
  }
}

async function save() {
  saving.value = true
  fields.value = {}
  notice.value = ''
  try {
    const saved = await requestFetch<AccountResponse>('/api/account', {
      method: 'POST',
      body: { firstName: firstName.value, lastName: lastName.value },
    })
    account.value = saved.account
    editing.value = false
    notice.value = 'Personal details saved.'
  }
  catch (cause) {
    if (accountStatus(cause) === 401) {
      await navigateTo(`/account/login?return=${encodeURIComponent('/account')}`, { redirectCode: 302 })
      return
    }
    fields.value = accountFields(cause)
    notice.value = accountMessage(cause, 'Personal details could not be saved. Try again.')
  }
  finally {
    saving.value = false
  }
}

function count(value: number, singular: string, plural: string, more: boolean) {
  if (more) {
    return `More than ${value} ${plural}`
  }
  return `${value} ${value === 1 ? singular : plural}`
}
</script>

<template>
  <AccountShell>
    <template #heading>
      <h1 class="ikona-h1 text-espresso">{{ account?.heading || 'My account' }}</h1>
    </template>
    <AccountState :pending="pending" :error="error" label="Your account" @retry="refresh()">
      <div v-if="account" class="ikona-account-stack" data-account-ready="true">
        <section class="ikona-account-panel" aria-labelledby="personal-details">
          <div class="ikona-account-panel-head">
            <h2 id="personal-details" class="ikona-h3 text-espresso">Personal details</h2>
            <IkonaButton v-if="!editing" variant="text" @click="edit">Edit</IkonaButton>
          </div>
          <IkonaNotice v-if="notice" class="mt-4" :tone="notice === 'Personal details saved.' ? 'success' : 'error'">{{ notice }}</IkonaNotice>
          <form v-if="editing" class="ikona-account-fields mt-6" @submit.prevent="save">
            <IkonaField v-model="firstName" label="First name" autocomplete="given-name" :error="fields.firstName" />
            <IkonaField v-model="lastName" label="Last name" autocomplete="family-name" :error="fields.lastName" />
            <div class="is-wide">
              <p class="ikona-label text-espresso">Email</p>
              <p class="ikona-body mt-2">{{ account.email || 'Shopify returned no email address.' }}</p>
            </div>
            <div class="is-wide">
              <p class="ikona-label text-espresso">Telephone</p>
              <p class="ikona-body mt-2">{{ account.phone || 'Shopify returned no telephone number.' }}</p>
              <p class="ikona-caption mt-2 text-ink-soft">Shopify does not accept a telephone change with the name update.</p>
            </div>
            <div class="ikona-account-actions is-wide">
              <IkonaButton type="submit" :loading="saving" :disabled="saving">Save</IkonaButton>
              <IkonaButton variant="text" type="button" :disabled="saving" @click="cancel">Cancel</IkonaButton>
            </div>
          </form>
          <dl v-else class="ikona-account-details">
            <div>
              <dt>First name</dt>
              <dd>{{ account.firstName || 'Shopify returned no first name.' }}</dd>
            </div>
            <div>
              <dt>Last name</dt>
              <dd>{{ account.lastName || 'Shopify returned no last name.' }}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{{ account.email || 'Shopify returned no email address.' }}</dd>
            </div>
            <div>
              <dt>Telephone</dt>
              <dd>{{ account.phone || 'Shopify returned no telephone number.' }}</dd>
            </div>
          </dl>
        </section>

        <section class="ikona-account-panel" aria-labelledby="order-summary">
          <h2 id="order-summary" class="ikona-h3 text-espresso">Orders</h2>
          <p class="ikona-small mt-2 text-ink-soft">{{ count(account.orderCount, 'order', 'orders', account.ordersHaveMore) }}</p>
          <div v-if="account.latestOrder" class="mt-6">
            <a class="ikona-account-order" :href="`/account/orders/${account.latestOrder.id}`">
              <span class="ikona-body text-espresso">{{ account.latestOrder.name }}</span>
              <span class="ikona-small text-ink-soft">{{ account.latestOrder.date }}</span>
              <span class="ikona-small text-ink-soft">{{ account.latestOrder.status }}</span>
              <span class="ikona-price text-espresso">{{ account.latestOrder.total }} {{ account.latestOrder.currencyCode }}</span>
            </a>
          </div>
          <IkonaEmpty v-else class="mt-6" title="You have no orders yet" description="Shopify returned no orders for this account.">
            <IkonaButton href="/shop">Explore the collection</IkonaButton>
          </IkonaEmpty>
        </section>

        <section class="ikona-account-panel" aria-labelledby="delivery-addresses">
          <h2 id="delivery-addresses" class="ikona-h3 text-espresso">Delivery addresses</h2>
          <p class="ikona-small mt-2 text-ink-soft">{{ count(account.addressCount, 'address', 'addresses', account.addressesHaveMore) }}</p>
          <div v-if="account.defaultAddress" class="mt-6">
            <p class="ikona-caption text-burgundy">Default delivery address</p>
            <p v-for="line in account.defaultAddress.lines" :key="line" class="ikona-body mt-1">{{ line }}</p>
          </div>
          <p v-else class="ikona-body mt-6 text-ink-soft">No address has been saved.</p>
          <a class="ikona-text-link mt-4" href="/account/addresses">Manage addresses</a>
        </section>

        <section class="ikona-account-panel" aria-labelledby="professional-access">
          <h2 id="professional-access" class="ikona-h3 text-espresso">Professional access</h2>
          <p class="ikona-body mt-4 text-ink-soft">Applications are not open.</p>
          <a class="ikona-text-link mt-4" href="/#professional">Professional access</a>
        </section>
      </div>
    </AccountState>
  </AccountShell>
</template>
