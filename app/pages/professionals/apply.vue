<script setup lang="ts">
import { applicationReceived } from '#shared/content/professionals'
import { professionalAccessMessage, type ProfessionalAccountPanel, type ProfessionalApplicationView } from '#shared/shopify/professional-application'

useSeoMeta({ title: 'Apply for professional access', robots: 'noindex, nofollow, noarchive' })

interface ApplicationResponse {
  status: ProfessionalApplicationView
  firstName?: string
  lastName?: string
  email?: string
  fields?: Record<string, string>
  panel?: ProfessionalAccountPanel
}

const requestFetch = useRequestFetch()
const { data, error, status, refresh } = await useAccountData('professional-application', () => requestFetch<ApplicationResponse>('/api/account/professional-application'))
const pending = computed(() => !data.value && (status.value === 'pending' || status.value === 'idle'))
const application = ref<ApplicationResponse | null>(null)
const fields = ref<Record<string, string>>({})
const submitting = ref(false)
const notice = ref('')

watch(data, (value) => {
  if (value) {
    application.value = value
  }
}, { immediate: true })

const panel = computed(() => application.value?.panel ?? null)
const received = computed(() => panel.value?.mode === 'submitted' && application.value?.status === 'pending')

async function submit(value: {
  firstName: string
  lastName: string
  businessName: string
  professionalType: string
  postcode: string
  methods: string[]
  instagram: string
  website: string
  declaration: boolean
}) {
  if (submitting.value) {
    return
  }
  submitting.value = true
  fields.value = {}
  notice.value = ''
  try {
    const saved = await requestFetch<ApplicationResponse>('/api/account/professional-application', {
      method: 'POST',
      body: value,
    })
    application.value = { ...application.value, status: saved.status }
  }
  catch (cause) {
    if (accountStatus(cause) === 401) {
      await navigateTo('/account/login?return=%2Fprofessionals%2Fapply', { redirectCode: 302 })
      return
    }
    if (accountStatus(cause) === 409) {
      const existing = cause && typeof cause === 'object' && 'data' in cause && cause.data && typeof cause.data === 'object' && 'status' in cause.data
        ? String((cause.data as { status?: unknown }).status ?? '')
        : ''
      const status: ProfessionalApplicationView = existing === 'approved' || existing === 'declined' || existing === 'suspended' || existing === 'pending'
        ? existing
        : 'unavailable'
      application.value = { ...application.value, status }
      return
    }
    fields.value = accountFields(cause)
    notice.value = Object.keys(fields.value).length > 0 ? '' : 'This application could not be saved. Try again.'
  }
  finally {
    submitting.value = false
  }
}
</script>

<template>
  <article class="bg-ivory text-espresso">
    <div class="ikona-container py-12 lg:py-24">
      <AccountState :pending="pending" :error="error" label="Your application" @retry="refresh()">
        <div v-if="received" class="max-w-[40rem]">
          <h1 class="ikona-h1 text-espresso">{{ applicationReceived.title }}</h1>
          <p class="ikona-body mt-4 text-espresso">{{ applicationReceived.body }}</p>
          <p class="ikona-body mt-4 text-espresso">{{ applicationReceived.next }}</p>
          <ProfessionalAccountDetails v-if="panel" :body="panel.body" :details="panel.details" :support="panel.support" :show-body="false" />
          <div class="mt-8 flex flex-col items-start gap-4">
            <IkonaTextLink href="/professionals/apply">{{ applicationReceived.viewAction }}</IkonaTextLink>
            <IkonaTextLink href="/shop">Continue shopping</IkonaTextLink>
          </div>
        </div>
        <div v-else-if="panel?.mode === 'apply' && application?.email" class="max-w-[52rem]">
          <h1 class="ikona-h1 text-espresso">Apply for professional access</h1>
          <p class="ikona-body mt-4 text-ink-soft">Tell us about your work. Submitting an application does not change the prices you see.</p>
          <IkonaNotice v-if="notice" class="mt-6" tone="error">{{ notice }}</IkonaNotice>
          <ProfessionalApplicationForm
            :first-name="application.firstName ?? ''"
            :last-name="application.lastName ?? ''"
            :email="application.email"
            :errors="fields"
            :submitting="submitting"
            @save="submit"
          />
        </div>
        <div v-else-if="panel" class="max-w-[40rem]">
          <h1 class="ikona-h1 text-espresso">Professional access</h1>
          <ProfessionalAccountDetails :body="panel.body" :href="panel.href" :label="panel.label" :details="panel.details" :support="panel.support" />
          <div class="mt-8">
            <IkonaTextLink href="/shop">Continue shopping</IkonaTextLink>
          </div>
        </div>
        <div v-else-if="application" class="max-w-[40rem]">
          <h1 class="ikona-h1 text-espresso">Professional access</h1>
          <p class="ikona-body mt-4 text-espresso">{{ professionalAccessMessage(application.status).body }}</p>
          <div class="mt-8">
            <IkonaTextLink href="/shop">Continue shopping</IkonaTextLink>
          </div>
        </div>
      </AccountState>
    </div>
  </article>
</template>
