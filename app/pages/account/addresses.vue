<script setup lang="ts">
import type { AddressDraft } from '~/components/account/AccountAddressForm.vue'
import type { PublicAddressPage } from '#shared/shopify/account-view'

useSeoMeta({ title: 'Addresses', robots: 'noindex, nofollow' })

const requestFetch = useRequestFetch()
const { data, error, status, refresh } = await useAccountData('customer-addresses', () => requestFetch<PublicAddressPage>('/api/account/addresses'))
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

function blank(defaultAddress: boolean) {
  draft.value = {
    firstName: '',
    lastName: '',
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
  editing.value = null
  notice.value = ''
  blank(addresses.value.length === 0)
  adding.value = true
}

function beginEdit(id: string) {
  const address = addresses.value.find(item => item.id === id)
  if (!address) {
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
}

function closeForm() {
  adding.value = false
  editing.value = null
  fields.value = {}
}

async function write(path: string, body: Record<string, unknown>, saved: string) {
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
    fields.value = accountFields(cause)
    noticeTone.value = 'error'
    notice.value = accountMessage(cause, 'The address could not be saved. Try again.')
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
  if (!removing.value) {
    return
  }
  return write(`/api/account/addresses/${removing.value}`, { action: 'delete' }, 'Address removed.')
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
        <IkonaEmpty v-if="addresses.length === 0 && !adding" title="No address has been saved" description="Shopify returned no delivery address.">
          <IkonaButton @click="beginAdd">Add an address</IkonaButton>
        </IkonaEmpty>
        <div v-else class="ikona-account-stack">
          <article v-for="address in addresses" :key="address.id" class="ikona-account-panel">
            <p v-if="address.default" class="ikona-caption text-burgundy">Default delivery address</p>
            <AccountAddressForm
              v-if="editing === address.id"
              v-model="draft"
              class="mt-4"
              :errors="fields"
              :busy="busy"
              submit-label="Save"
              @save="saveExisting"
              @cancel="closeForm"
            />
            <template v-else>
              <p v-for="line in address.lines" :key="line" class="ikona-body mt-1">{{ line }}</p>
              <div class="ikona-account-actions mt-4">
                <IkonaButton variant="text" @click="beginEdit(address.id)">Edit</IkonaButton>
                <IkonaButton v-if="!address.default" variant="text" :disabled="busy" @click="makeDefault(address.id)">Set as default</IkonaButton>
                <IkonaButton variant="text" @click="removing = address.id">Remove</IkonaButton>
              </div>
            </template>
          </article>
          <section v-if="adding" class="ikona-account-panel" aria-labelledby="add-address">
            <h2 id="add-address" class="ikona-h3 text-espresso">Add an address</h2>
            <AccountAddressForm v-model="draft" class="mt-6" :errors="fields" :busy="busy" submit-label="Save" @save="saveNew" @cancel="closeForm" />
          </section>
          <IkonaButton v-else-if="addresses.length > 0" variant="outline" @click="beginAdd">Add an address</IkonaButton>
        </div>
        <p v-if="page?.hasMore" class="ikona-caption mt-6 text-ink-soft">Shopify returned more addresses than this page shows.</p>
      </div>
    </AccountState>
    <IkonaDialog :open="removingAddress !== null" title="Remove this address?" @close="removing = null">
      <p v-if="removingAddress">{{ removingAddress.lines[0] }} will be removed from this account.</p>
      <div class="ikona-account-actions mt-6">
        <IkonaButton :loading="busy" :disabled="busy" @click="remove">Remove address</IkonaButton>
      </div>
    </IkonaDialog>
  </AccountShell>
</template>
