<script setup lang="ts">
import type { AddressDraft } from '~/components/account/AccountAddressForm.vue'
import type { PublicAccount, PublicAddressPage } from '#shared/shopify/account-view'

useSeoMeta({ title: 'Addresses', robots: 'noindex, nofollow, noarchive' })

interface AccountResponse {
  account: PublicAccount
}

const requestFetch = useRequestFetch()
const { data, error, status, refresh } = await useAccountData('customer-addresses', () => requestFetch<PublicAddressPage>('/api/account/addresses'))
const profile = await useAccountData('customer-account', () => requestFetch<AccountResponse>('/api/account'))
const pending = computed(() => !data.value && (status.value === 'pending' || status.value === 'idle'))
const page = ref<PublicAddressPage | null>(null)
watch(data, (value) => {
  if (value) {
    page.value = value
  }
}, { immediate: true })
const addresses = computed(() => page.value?.addresses ?? [])
const adding = ref(false)
const editing = ref<string | null>(null)
const removing = ref<string | null>(null)
const busy = ref(false)
const notice = ref('')
const noticeTone = ref<'success' | 'error'>('success')
const fields = ref<Record<string, string>>({})
const draft = ref<AddressDraft>({
  firstName: '',
  lastName: '',
  address1: '',
  address2: '',
  city: '',
  zoneCode: '',
  zip: '',
  countryCode: 'GB',
  phone: '',
  defaultAddress: true,
})

const visibleFields = ['firstName', 'lastName', 'address1', 'address2', 'city', 'zoneCode', 'zip', 'countryCode', 'phone', 'defaultAddress']

function blank(defaultAddress: boolean) {
  const account = profile.data.value?.account
  draft.value = {
    firstName: account?.firstName ?? '',
    lastName: account?.lastName ?? '',
    address1: '',
    address2: '',
    city: '',
    zoneCode: '',
    zip: '',
    countryCode: 'GB',
    phone: '',
    defaultAddress,
  }
  fields.value = {}
}

function beginAdd() {
  if (busy.value) {
    return
  }
  editing.value = null
  notice.value = ''
  blank(addresses.value.length === 0)
  adding.value = true
  reveal('add-address')
}

function beginEdit(id: string) {
  const address = addresses.value.find(item => item.id === id)
  if (!address || busy.value) {
    return
  }
  adding.value = false
  notice.value = ''
  fields.value = {}
  draft.value = {
    firstName: address.firstName,
    lastName: address.lastName,
    address1: address.address1,
    address2: address.address2,
    city: address.city,
    zoneCode: address.zoneCode,
    zip: address.zip,
    countryCode: address.countryCode,
    phone: address.phone ?? '',
    defaultAddress: address.default,
  }
  editing.value = id
  reveal(`edit-address-${id}`)
}

function closeForm() {
  adding.value = false
  editing.value = null
  fields.value = {}
}

async function write(path: string, body: Record<string, unknown>, saved: string) {
  if (busy.value) {
    return
  }
  busy.value = true
  fields.value = {}
  notice.value = ''
  try {
    page.value = await requestFetch<PublicAddressPage>(path, { method: 'POST', body })
    closeForm()
    removing.value = null
    noticeTone.value = 'success'
    notice.value = saved
  }
  catch (cause) {
    if (accountStatus(cause) === 401) {
      await navigateTo('/account/login?return=%2Faccount%2Faddresses', { redirectCode: 302 })
      return
    }
    removing.value = null
    const nextFields = accountFields(cause)
    fields.value = nextFields
    noticeTone.value = 'error'
    const message = accountMessage(cause, 'The address could not be saved. Try again.')
    notice.value = visibleFields.some(key => nextFields[key]) ? '' : message
  }
  finally {
    busy.value = false
  }
}

function payload() {
  return {
    firstName: draft.value.firstName,
    lastName: draft.value.lastName,
    address1: draft.value.address1,
    address2: draft.value.address2,
    city: draft.value.city,
    zoneCode: draft.value.zoneCode,
    zip: draft.value.zip,
    countryCode: draft.value.countryCode,
    phone: draft.value.phone,
    defaultAddress: draft.value.defaultAddress,
  }
}

function saveNew() {
  return write('/api/account/addresses', payload(), 'Address saved.')
}

function saveExisting() {
  if (!editing.value) {
    return
  }
  return write(`/api/account/addresses/${editing.value}`, payload(), 'Address updated.')
}

function makeDefault(id: string) {
  return write(`/api/account/addresses/${id}`, { action: 'default' }, 'Default delivery address updated.')
}

function remove() {
  if (!removing.value || removingAddress.value?.default) {
    return
  }
  return write(`/api/account/addresses/${removing.value}`, { action: 'delete' }, 'Address removed.')
}

function reveal(id: string) {
  nextTick(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }))
}

const removingAddress = computed(() => addresses.value.find(address => address.id === removing.value) ?? null)
</script>

<template>
  <AccountShell>
    <template #heading>
      <h1 class="ikona-h1 text-espresso">Addresses</h1>
    </template>
    <AccountState :pending="pending" :error="error" label="Addresses" @retry="refresh()">
      <div data-account-ready="true">
        <IkonaNotice v-if="notice" class="mb-6" :tone="noticeTone">{{ notice }}</IkonaNotice>
        <section v-if="addresses.length === 0 && !adding" class="ikona-account-panel">
          <div class="ikona-account-empty">
            <p class="ikona-h4 text-espresso">No address has been saved</p>
            <p class="ikona-body text-ink-soft">Add a delivery address for your next order.</p>
            <IkonaButton class="ikona-account-add" @click="beginAdd">Add an address</IkonaButton>
          </div>
        </section>
        <template v-else>
          <div class="ikona-account-cards">
            <article
              v-for="address in addresses"
              :key="address.id"
              class="ikona-account-panel ikona-account-card"
              :class="{ 'is-form': editing === address.id }"
            >
              <template v-if="editing === address.id">
                <h2 :id="`edit-address-${address.id}`" class="ikona-h3 text-espresso">Edit address</h2>
                <AccountAddressForm
                  v-model="draft"
                  class="mt-6"
                  :errors="fields"
                  :busy="busy"
                  submit-label="Save changes"
                  @save="saveExisting"
                  @cancel="closeForm"
                />
              </template>
              <template v-else>
                <p v-if="address.default" class="ikona-caption text-burgundy">Default delivery address</p>
                <p v-for="line in address.lines" :key="line" class="ikona-account-value ikona-body mt-1">{{ line }}</p>
                <div class="ikona-account-actions mt-4">
                  <IkonaButton variant="text" @click="beginEdit(address.id)">Edit</IkonaButton>
                  <IkonaButton v-if="!address.default" variant="text" :disabled="busy" @click="makeDefault(address.id)">Set as default</IkonaButton>
                  <IkonaButton variant="text" @click="removing = address.id">Remove</IkonaButton>
                </div>
              </template>
            </article>
            <section v-if="adding" id="add-address" class="ikona-account-panel is-form" aria-labelledby="add-address-heading">
              <h2 id="add-address-heading" class="ikona-h3 text-espresso">Add an address</h2>
              <AccountAddressForm v-model="draft" class="mt-6" :errors="fields" :busy="busy" submit-label="Save changes" @save="saveNew" @cancel="closeForm" />
            </section>
          </div>
          <IkonaButton v-if="!adding && addresses.length > 0" class="ikona-account-add mt-6" variant="outline" @click="beginAdd">Add an address</IkonaButton>
        </template>
        <p v-if="page?.hasMore" class="ikona-caption mt-6 text-ink-soft">Some addresses are not shown on this page.</p>
      </div>
    </AccountState>
    <IkonaDialog :open="removingAddress !== null" title="Remove this address?" @close="removing = null">
      <p v-if="removingAddress?.default">This is the default delivery address. Add another address and set it as the default before removing this one.</p>
      <p v-else-if="removingAddress">{{ removingAddress.lines[0] }} will be removed from this account.</p>
      <template v-if="removingAddress && !removingAddress.default" #actions>
        <IkonaButton variant="outline" @click="removing = null">Cancel</IkonaButton>
        <IkonaButton :loading="busy" :disabled="busy" @click="remove">Remove address</IkonaButton>
      </template>
    </IkonaDialog>
  </AccountShell>
</template>
