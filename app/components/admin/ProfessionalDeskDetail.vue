<script setup lang="ts">
import { deskStatusLabel, deskStatusTone, formatDeskTimestamp, type DeskAction, type DeskDetail } from '#shared/shopify/professional-desk'

const props = defineProps<{ detail: DeskDetail, compact?: boolean }>()
const emit = defineEmits<{ decided: [] }>()
const route = useRoute()
const session = useDeskSession()
const pendingAction = ref<DeskAction['id'] | null>(null)
const busy = ref(false)
const decisionMessage = ref('')
const address1 = ref('')
const city = ref('')
const postcode = ref('')
const customerReason = ref('')
const internalNotes = ref('')

const pendingLabel = computed(() => props.detail.actions.find(item => item.id === pendingAction.value)?.label ?? 'decision')
const confirmCopy = computed(() => {
  if (pendingAction.value === 'approve') {
    return 'Approval creates or reuses one company and location, assigns Ordering only, and adds that location to IKONA Professional UK. It is recorded only after Shopify returns a professional price.'
  }
  if (pendingAction.value === 'decline') {
    return 'Decline keeps retail pricing and does not create a company. The reason below is visible to the customer. Internal notes are not.'
  }
  if (pendingAction.value === 'suspend') {
    return 'Suspension revokes Ordering only and removes that customer\'s dedicated location from IKONA Professional UK. The customer, company, location, and history stay in place. A location used by another ordering contact stays in the market.'
  }
  if (pendingAction.value === 'reinstate') {
    return 'Reinstatement assigns Ordering only again and returns the existing location to IKONA Professional UK. It is recorded only after Shopify returns the professional prices.'
  }
  return 'Reopening returns the application to pending review and does not create a company.'
})

function begin(id: DeskAction['id']) {
  pendingAction.value = id
  decisionMessage.value = ''
}

async function confirm() {
  if (!pendingAction.value || busy.value) {
    return
  }
  busy.value = true
  decisionMessage.value = 'Applying the decision.'
  try {
    const shopify = (window as Window & { shopify?: { idToken?: () => Promise<string> } }).shopify
    const token = shopify?.idToken ? await shopify.idToken() : session.token.value
    const response = await $fetch<{ message?: string }>(`/api/admin/professionals/${props.detail.customerNumber}/decision`, {
      method: 'POST',
      headers: token ? { authorization: `Bearer ${token}` } : undefined,
      body: {
        action: pendingAction.value,
        address: pendingAction.value === 'approve' ? { address1: address1.value, city: city.value, postcode: postcode.value, countryCode: 'GB' } : null,
        customerReason: customerReason.value,
        internalNotes: internalNotes.value,
      },
    })
    decisionMessage.value = response.message ?? 'The decision has been recorded.'
    pendingAction.value = null
    emit('decided')
  }
  catch (error) {
    const data = error && typeof error === 'object' && 'data' in error ? (error as { data?: { message?: string } }).data : null
    decisionMessage.value = data?.message ?? 'The decision could not be completed. Resume it if a claim is still open.'
  }
  finally {
    busy.value = false
  }
}

function shown(value: string | null, empty = 'Not supplied') {
  return value && value.length > 0 ? value : empty
}

const backHref = computed(() => {
  const fixture = typeof route.query.fixture === 'string' ? route.query.fixture : ''
  if (fixture === 'missing-review' || fixture === 'disagreement' || fixture === 'eligible' || fixture === 'empty') {
    return '/admin/professionals?fixture=pending'
  }
  return '/admin/professionals'
})

function discrepancyBody(text: string) {
  const body = text.replace(/^Eligibility discrepancy:\s*/i, '')
  return body.charAt(0).toUpperCase() + body.slice(1)
}

const accessSummary = computed(() => {
  if (props.detail.customerBlock.variant === 'active-professional') {
    return 'Professional access active. An application is not required.'
  }
  return props.detail.eligibilitySummary
})
</script>

<template>
  <div :class="compact ? '' : 'ikona-desk__main'">
    <s-banner v-if="detail.label" tone="info">
      <s-paragraph>{{ detail.label }}</s-paragraph>
    </s-banner>
    <template v-if="compact">
      <h2 class="ikona-desk__heading">IKONA Professionals</h2>
      <s-badge :tone="detail.customerBlock.tone" size="large">{{ detail.customerBlock.badge }}</s-badge>
      <dl class="ikona-desk__list">
        <template v-for="row in detail.customerBlock.rows" :key="row.label">
          <dt>{{ row.label }}</dt>
          <dd>{{ row.value }}</dd>
        </template>
      </dl>
      <p v-if="detail.customerBlock.actionLabel && detail.customerBlock.actionPath">
        <NuxtLink :to="detail.customerBlock.actionPath">{{ detail.customerBlock.actionLabel }}</NuxtLink>
      </p>
    </template>
    <template v-else>
      <p><NuxtLink :to="backHref">Back to applications</NuxtLink></p>
      <h1 class="ikona-desk__heading">{{ detail.applicantName ?? detail.accountName ?? 'Customer' }}</h1>
      <p class="ikona-desk__lede">
        <s-badge :tone="detail.customerBlock.variant === 'active-professional' ? 'success' : deskStatusTone(detail.applicationStatus)" size="large">
          {{ detail.customerBlock.variant === 'active-professional' ? 'Professional access active' : deskStatusLabel(detail.applicationStatus) }}
        </s-badge>
        <a :href="detail.adminUrl">Open the Shopify customer</a>
      </p>
      <s-banner v-if="detail.disagreement" tone="warning" heading="Eligibility discrepancy">
        <s-paragraph>{{ discrepancyBody(detail.disagreement) }}</s-paragraph>
      </s-banner>
      <div class="ikona-desk__stack">
        <section class="ikona-desk__card" aria-labelledby="applicant-details">
          <h2 id="applicant-details">Applicant details</h2>
          <dl class="ikona-desk__list">
            <dt>Applicant</dt>
            <dd>{{ shown(detail.applicantName, 'Not recorded') }}</dd>
            <dt>Account name</dt>
            <dd>{{ shown(detail.accountName, 'Not recorded') }}</dd>
            <dt>Account email</dt>
            <dd>{{ shown(detail.accountEmail, 'Not recorded') }}</dd>
            <dt>Application email</dt>
            <dd>{{ shown(detail.applicationEmail, 'Not recorded') }}</dd>
            <dt>Business</dt>
            <dd>{{ shown(detail.businessName, 'Not recorded') }}</dd>
            <dt>Professional type</dt>
            <dd>{{ shown(detail.professionalType, 'Not recorded') }}</dd>
            <dt>Business postcode</dt>
            <dd>{{ shown(detail.postcode, 'Not recorded') }}</dd>
            <dt>Extension methods</dt>
            <dd>{{ detail.methods.length > 0 ? detail.methods.join(', ') : 'Not recorded' }}</dd>
            <dt>Instagram</dt>
            <dd>{{ shown(detail.instagram) }}</dd>
            <dt>Website</dt>
            <dd>{{ shown(detail.website) }}</dd>
            <dt>Declaration</dt>
            <dd>{{ formatDeskTimestamp(detail.declarationAcceptedAt) }}</dd>
            <dt>Submitted</dt>
            <dd>{{ formatDeskTimestamp(detail.submittedAt) }}</dd>
            <dt>Verified address</dt>
            <dd>{{ shown(detail.verifiedAddress) }}</dd>
            <dt>Customer decision reason</dt>
            <dd>{{ shown(detail.customerDecisionReason) }}</dd>
          </dl>
        </section>
        <section class="ikona-desk__card" aria-labelledby="professional-access">
          <h2 id="professional-access">Professional access and decision actions</h2>
          <p>{{ accessSummary }}</p>
          <dl v-if="detail.customerBlock.variant === 'active-professional'" class="ikona-desk__list">
            <template v-for="row in detail.customerBlock.rows" :key="row.label">
              <dt>{{ row.label }}</dt>
              <dd>{{ row.value }}</dd>
            </template>
          </dl>
          <p v-if="detail.operationSummary">{{ detail.operationSummary }}</p>
          <p v-if="detail.actions.length === 0">There is no application decision to make.</p>
          <div v-else class="ikona-desk__actions">
            <s-button
              v-for="item in detail.actions"
              :key="item.id"
              type="button"
              :disabled="!item.enabled || busy"
              :title="item.reason"
              @click="begin(item.id)"
            >{{ item.label }}</s-button>
          </div>
          <p v-if="detail.actions.length > 0 && detail.actions.every(item => !item.enabled)">These actions are unavailable in this version.</p>
          <form v-if="pendingAction" class="ikona-desk__stack" @submit.prevent="confirm">
            <s-banner tone="warning" :heading="`Confirm ${pendingLabel}`">
              <s-paragraph>{{ confirmCopy }}</s-paragraph>
            </s-banner>
            <label v-if="pendingAction === 'approve'" class="ikona-desk__field">Street<input v-model="address1" name="address1" autocomplete="off" required></label>
            <label v-if="pendingAction === 'approve'" class="ikona-desk__field">City<input v-model="city" name="city" autocomplete="off" required></label>
            <label v-if="pendingAction === 'approve'" class="ikona-desk__field">Postcode<input v-model="postcode" name="postcode" autocomplete="off" required></label>
            <label v-if="pendingAction === 'decline'" class="ikona-desk__field">Reason the customer will see<textarea v-model="customerReason" name="customerReason" required /></label>
            <label class="ikona-desk__field">Internal notes<textarea v-model="internalNotes" name="internalNotes" /></label>
            <p v-if="decisionMessage" role="status">{{ decisionMessage }}</p>
            <div class="ikona-desk__actions">
              <s-button type="submit" :disabled="busy">Confirm {{ pendingLabel }}</s-button>
              <s-button type="button" variant="secondary" :disabled="busy" @click="pendingAction = null">Cancel</s-button>
            </div>
          </form>
        </section>
        <section class="ikona-desk__card" aria-labelledby="internal-notes">
          <h2 id="internal-notes">Internal notes</h2>
          <p>{{ detail.internalNotes }}</p>
          <p v-if="detail.actions.every(item => !item.enabled)">Notes are read only in this version.</p>
        </section>
        <section class="ikona-desk__card" aria-labelledby="activity-history">
          <h2 id="activity-history">Activity and audit history</h2>
          <p>{{ detail.reviewRecord }}</p>
          <ul v-if="detail.history.length > 0">
            <li v-for="entry in detail.history" :key="entry.label">{{ entry.label }} · {{ formatDeskTimestamp(entry.at) }}</li>
          </ul>
          <p v-else>No application history is stored.</p>
        </section>
        <details class="ikona-desk__technical">
          <summary>Technical Shopify details</summary>
          <dl class="ikona-desk__list">
            <dt>Company</dt>
            <dd>{{ shown(detail.companyName, 'None') }}</dd>
            <dt>Location</dt>
            <dd>{{ shown(detail.locationName, 'None') }}</dd>
            <dt>Role</dt>
            <dd>{{ shown(detail.roleName, 'None') }}<template v-if="detail.extraRoles > 0">, plus {{ detail.extraRoles }} more</template></dd>
            <dt>Professional market</dt>
            <dd>{{ shown(detail.professionalMarket, 'Not confirmed') }}</dd>
            <dt>Market membership</dt>
            <dd>{{ detail.onProfessionalMarket === null ? 'Not confirmed' : detail.onProfessionalMarket ? 'This location is on the professional market' : 'Not on the professional market' }}</dd>
            <dt>Storefront behaviour</dt>
            <dd>{{ detail.storefrontSummary }}</dd>
            <dt>Pricing read</dt>
            <dd>{{ detail.pricingSummary }}</dd>
            <dt>Provisioning</dt>
            <dd>{{ detail.provisioning }}</dd>
          </dl>
        </details>
      </div>
    </template>
  </div>
</template>
