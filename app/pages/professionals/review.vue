<script setup lang="ts">
import { applicationReceived } from '#shared/content/professionals'
import { professionalAccessMessage, readProfessionalApplicationInput } from '#shared/shopify/professional-application'

if (!import.meta.dev) {
  throw createError({ statusCode: 404, statusMessage: 'Not found' })
}

useSeoMeta({ title: 'Professional application fixture', robots: 'noindex, nofollow' })

const route = useRoute()
const view = computed(() => typeof route.query.view === 'string' ? route.query.view : 'form')
const pendingAccount = professionalAccessMessage('pending')
const errors = ref<Record<string, string>>({})

function onSubmit(value: Record<string, unknown>) {
  const result = readProfessionalApplicationInput(value)
  errors.value = result.ok ? {} : result.fields
}

const validationErrors = {
  firstName: 'Enter your first name.',
  lastName: 'Enter your last name.',
  businessName: 'Enter the business or salon name.',
  professionalType: 'Select a professional type.',
  postcode: 'Enter a business postcode.',
  methods: 'Select at least one extension method.',
  declaration: 'Confirm that you are a hair extension professional and that these details are accurate.',
}
</script>

<template>
  <AccountShell v-if="view === 'account'">
    <template #heading>
      <p class="ikona-caption text-burgundy">Test fixture. This is not a live application.</p>
      <h1 class="ikona-h1 mt-3 text-espresso">My account</h1>
      <p class="ikona-account-welcome ikona-body mt-3 text-ink-soft">Welcome back.</p>
    </template>
    <div class="ikona-account-stack" data-account-ready="true" data-application-fixture="account">
      <section class="ikona-account-panel" aria-labelledby="professional-access">
        <h2 id="professional-access" class="ikona-h3 text-espresso">Professional access</h2>
        <p class="ikona-body mt-4 text-ink-soft">{{ pendingAccount.body }}</p>
        <a class="ikona-text-link mt-4" :href="pendingAccount.href">{{ pendingAccount.label }}</a>
      </section>
    </div>
  </AccountShell>
  <article v-else class="bg-ivory text-espresso">
    <div class="ikona-container py-12 lg:py-24">
      <p class="ikona-caption text-burgundy">Test fixture. This is not a live application.</p>
      <div v-if="view === 'received'" class="mt-6 max-w-[40rem]" data-application-fixture="received">
        <h1 class="ikona-h1 text-espresso">{{ applicationReceived.title }}</h1>
        <p class="ikona-body mt-4 text-espresso">{{ applicationReceived.body }}</p>
        <p class="ikona-body mt-4 text-espresso">{{ applicationReceived.next }}</p>
        <div class="mt-8 flex flex-col items-start gap-4">
          <IkonaTextLink href="/professionals/apply">{{ applicationReceived.viewAction }}</IkonaTextLink>
          <IkonaTextLink href="/shop">Continue shopping</IkonaTextLink>
        </div>
      </div>
      <div v-else class="mt-6 max-w-[52rem]" :data-application-fixture="view === 'invalid' ? 'invalid' : 'form'">
        <h1 class="ikona-h1 text-espresso">Apply for professional access</h1>
        <p class="ikona-body mt-4 text-ink-soft">Tell us about your work. Submitting an application does not change the prices you see.</p>
        <ProfessionalApplicationForm
          :first-name="view === 'invalid' ? '' : 'Alexandra'"
          :last-name="view === 'invalid' ? '' : 'Montague'"
          email="alexandra.montague@example.com"
          :errors="view === 'invalid' ? validationErrors : errors"
          :submitting="false"
          @save="onSubmit"
        />
      </div>
    </div>
  </article>
</template>
