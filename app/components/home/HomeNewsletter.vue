<script setup lang="ts">
import { homepage } from '#shared/content/homepage'

const email = ref('')
const sent = ref(false)
const emailId = useId()

function onSubmit() {
  sent.value = true
  email.value = ''
}
</script>

<template>
  <section id="newsletter" class="bg-stone" aria-labelledby="newsletter-heading">
    <div class="ikona-container py-12 text-center lg:py-24">
      <IkonaSectionHeading
        id="newsletter-heading"
        class="ikona-reading mx-auto"
        :eyebrow="homepage.newsletterEyebrow"
        :title="homepage.newsletterTitle"
        :intro="homepage.newsletterIntro"
      />
      <form class="mx-auto mt-8 flex w-full max-w-3xl flex-col gap-3 md:flex-row md:gap-0" @submit.prevent="onSubmit">
        <label class="sr-only" :for="emailId">Email</label>
        <input
          :id="emailId"
          v-model="email"
          class="ikona-field min-w-0 md:flex-1"
          type="email"
          autocomplete="email"
          placeholder="Your email address"
        >
        <IkonaButton class="max-md:w-full md:shrink-0" type="submit">{{ homepage.newsletterAction }}</IkonaButton>
      </form>
      <p v-if="sent" class="ikona-body mt-4 text-espresso" role="status">
        {{ homepage.newsletterConfirmation }}
      </p>
    </div>
  </section>
</template>
