<script setup lang="ts">
import { formatDeskTimestamp, type DeskDetail } from '#shared/shopify/professional-desk'

defineProps<{ detail: DeskDetail, compact?: boolean }>()

function shown(value: string | null, empty = 'Not supplied') {
  return value && value.length > 0 ? value : empty
}

function statusLabel(status: DeskDetail['applicationStatus']) {
  if (status === 'not-applied') {
    return 'No application'
  }
  if (status === 'unreadable') {
    return 'Could not be read'
  }
  return status
}
</script>

<template>
  <div :class="compact ? '' : 'ikona-desk__main'">
    <p v-if="detail.label" class="ikona-desk__notice">{{ detail.label }}</p>
    <p v-if="detail.disagreement" class="ikona-desk__notice ikona-desk__notice--critical">{{ detail.disagreement }}</p>
    <h1 class="ikona-desk__heading">{{ detail.applicantName ?? detail.accountName ?? 'Customer' }}</h1>
    <p class="ikona-desk__lede">
      <span class="ikona-desk__status" :class="detail.applicationStatus === 'not-applied' || detail.applicationStatus === 'unreadable' ? '' : `ikona-desk__status--${detail.applicationStatus}`">{{ statusLabel(detail.applicationStatus) }}</span>
      <a :href="detail.adminUrl">Open the Shopify customer</a>
    </p>
    <div v-if="compact" class="ikona-desk__card">
      <h2>IKONA Professionals</h2>
      <dl class="ikona-desk__list">
        <dt>Application status</dt>
        <dd>{{ statusLabel(detail.applicationStatus) }}</dd>
        <dt>Submitted</dt>
        <dd>{{ formatDeskTimestamp(detail.submittedAt) }}</dd>
        <dt>Business</dt>
        <dd>{{ shown(detail.businessName, 'Not recorded') }}</dd>
        <dt>Professional eligibility</dt>
        <dd>{{ detail.eligibilitySummary }}</dd>
      </dl>
      <p><NuxtLink :to="`/admin/professionals/${detail.customerNumber}`">Open the full review</NuxtLink></p>
    </div>
    <div v-else class="ikona-desk__grid">
      <section class="ikona-desk__card">
        <h2>Application</h2>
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
          <dd>Not recorded</dd>
          <dt>Customer decision reason</dt>
          <dd>Not recorded</dd>
        </dl>
      </section>
      <section class="ikona-desk__card">
        <h2>Shopify eligibility</h2>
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
          <dt>Eligibility</dt>
          <dd>{{ detail.eligibilitySummary }}</dd>
          <dt>Pricing</dt>
          <dd>{{ detail.pricingSummary }}</dd>
          <dt>Storefront rule</dt>
          <dd>{{ detail.storefrontSummary }}</dd>
          <dt>Provisioning</dt>
          <dd>{{ detail.provisioning }}</dd>
        </dl>
      </section>
      <section class="ikona-desk__card">
        <h2>Review record</h2>
        <p>{{ detail.reviewRecord }}</p>
        <p>{{ detail.internalNotes }}</p>
        <h2>History</h2>
        <ul v-if="detail.history.length > 0">
          <li v-for="entry in detail.history" :key="entry.label">{{ entry.label }} · {{ formatDeskTimestamp(entry.at) }}</li>
        </ul>
        <p v-else>No application history is stored.</p>
      </section>
      <section class="ikona-desk__card">
        <h2>Decision actions</h2>
        <p v-if="detail.actions.length === 0">There is no application decision to make.</p>
        <div v-else class="ikona-desk__actions">
          <button v-for="item in detail.actions" :key="item.id" type="button" disabled :title="item.reason">{{ item.label }}</button>
        </div>
      </section>
    </div>
  </div>
</template>
