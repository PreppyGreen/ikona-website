<script setup lang="ts">
import type { PublicAccount } from '#shared/shopify/account-view'
import { professionalAccessMessage, type ProfessionalAccountPanel, type ProfessionalApplicationView } from '#shared/shopify/professional-application'

useSeoMeta({ title: 'My account', robots: 'noindex, nofollow, noarchive' })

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
const professional = ref<ProfessionalApplicationView | null>(null)
const professionalPanel = ref<ProfessionalAccountPanel | null>(null)

watch(account, (value) => {
  if (value && !editing.value) {
    firstName.value = value.firstName
    lastName.value = value.lastName
  }
}, { immediate: true })

const professionalMessage = computed(() => professionalPanel.value ?? (professional.value ? { ...professionalAccessMessage(professional.value), support: false, details: [] } : null))

onMounted(async () => {
  try {
    const result = await requestFetch<{ status: ProfessionalApplicationView, panel?: ProfessionalAccountPanel }>('/api/account/professional-application')
    professional.value = result.status
    professionalPanel.value = result.panel ?? null
  }
  catch {
    professional.value = 'unavailable'
  }
})

const welcome = computed(() => {
  const name = account.value?.firstName.trim()
  return name ? `Welcome back, ${name}.` : 'Welcome back.'
})

function edit() {
  if (!account.value || saving.value) {
    return
  }
  firstName.value = account.value.firstName
  lastName.value = account.value.lastName
  fields.value = {}
  notice.value = ''
  editing.value = true
  reveal('personal-details')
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
  if (saving.value) {
    return
  }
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
    notice.value = Object.keys(fields.value).length > 0 ? '' : accountMessage(cause, 'Personal details could not be saved. Try again.')
  }
  finally {
    saving.value = false
  }
}

function reveal(id: string) {
  nextTick(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }))
}
</script>

<template>
  <AccountShell>
    <template #heading>
      <h1 class="ikona-h1 text-espresso">My account</h1>
      <p v-if="account" class="ikona-account-welcome ikona-body mt-3 text-ink-soft">{{ welcome }}</p>
    </template>
    <AccountState :pending="pending" :error="error" label="Your account" @retry="refresh()">
      <div v-if="account" class="ikona-account-stack" data-account-ready="true">
        <section class="ikona-account-panel" aria-labelledby="personal-details">
          <div class="ikona-account-panel-head">
            <h2 id="personal-details" class="ikona-h3 text-espresso">Personal details</h2>
            <IkonaButton v-if="!editing" variant="text" @click="edit">Edit details</IkonaButton>
          </div>
          <IkonaNotice v-if="notice" class="mt-4" :tone="notice === 'Personal details saved.' ? 'success' : 'error'">{{ notice }}</IkonaNotice>
          <form v-if="editing" class="ikona-account-fields mt-6" @submit.prevent="save">
            <IkonaField v-model="firstName" label="First name" autocomplete="given-name" :error="fields.firstName" />
            <IkonaField v-model="lastName" label="Last name" autocomplete="family-name" :error="fields.lastName" />
            <div>
              <p class="ikona-label text-espresso">Email</p>
              <p class="ikona-account-value ikona-body mt-2">{{ account.email || 'Not provided' }}</p>
            </div>
            <div>
              <p class="ikona-label text-espresso">Telephone</p>
              <p class="ikona-account-value ikona-body mt-2">{{ account.phone || 'Not provided' }}</p>
            </div>
            <div class="ikona-account-actions is-wide">
              <IkonaButton type="submit" :loading="saving" :disabled="saving">Save changes</IkonaButton>
              <IkonaButton variant="text" type="button" :disabled="saving" @click="cancel">Cancel</IkonaButton>
            </div>
          </form>
          <dl v-else class="ikona-account-details">
            <div>
              <dt>First name</dt>
              <dd>{{ account.firstName || 'Not provided' }}</dd>
            </div>
            <div>
              <dt>Last name</dt>
              <dd>{{ account.lastName || 'Not provided' }}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{{ account.email || 'Not provided' }}</dd>
            </div>
            <div>
              <dt>Telephone</dt>
              <dd>{{ account.phone || 'Not provided' }}</dd>
            </div>
          </dl>
        </section>

        <section class="ikona-account-panel" aria-labelledby="order-summary">
          <h2 id="order-summary" class="ikona-h3 text-espresso">Orders</h2>
          <AccountOrderLink v-if="account.latestOrder" :order="account.latestOrder" />
          <AccountOrderEmpty v-else />
        </section>

        <section class="ikona-account-panel" aria-labelledby="delivery-addresses">
          <h2 id="delivery-addresses" class="ikona-h3 text-espresso">Delivery addresses</h2>
          <div v-if="account.defaultAddress" class="mt-6">
            <p class="ikona-caption text-burgundy">Default delivery address</p>
            <p v-for="line in account.defaultAddress.lines" :key="line" class="ikona-account-value ikona-body mt-1">{{ line }}</p>
          </div>
          <p v-else class="ikona-body mt-6 text-ink-soft">No address has been saved.</p>
          <a class="ikona-text-link mt-4" href="/account/addresses">Manage addresses</a>
        </section>

        <section class="ikona-account-panel" aria-labelledby="professional-access">
          <h2 id="professional-access" class="ikona-h3 text-espresso">Professional access</h2>
          <ProfessionalAccountDetails
            v-if="professionalMessage"
            :body="professionalMessage.body"
            :href="professionalMessage.href"
            :label="professionalMessage.label"
            :details="professionalMessage.details"
            :support="professionalMessage.support"
          />
        </section>
      </div>
    </AccountState>
  </AccountShell>
</template>
