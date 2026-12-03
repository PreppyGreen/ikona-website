<script setup lang="ts">
import type { EditorialDocument } from '#shared/editorial/document'
import { editorialFrame, imageWebp } from '../editorial/frames'

const props = defineProps<{
  document: EditorialDocument
}>()

const salon = computed(() => props.document.hero ? editorialFrame(props.document.hero) : null)
const name = ref('')
const email = ref('')
const order = ref('')
const message = ref('')
const errors = reactive({ name: '', email: '', message: '' })
const notice = ref('')

function send() {
  errors.name = name.value.trim() ? '' : 'Enter your name.'
  errors.email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) ? '' : 'Enter a valid email address.'
  errors.message = message.value.trim() ? '' : 'Enter a message.'
  notice.value = errors.name || errors.email || errors.message
    ? ''
    : 'The message has not been sent. A customer-care destination has not been approved.'
}

const links = [
  { label: 'Delivery and returns', href: '/delivery-returns' },
  { label: 'Frequently asked questions', href: '/faq' },
  { label: 'Hair care guide', href: '/haircare-guide' },
  { label: 'My account', href: '/account' },
] as const
</script>

<template>
  <article class="care-page editorial-page bg-ivory text-espresso">
    <header class="editorial-header ikona-container">
      <nav class="ikona-breadcrumbs" aria-label="Breadcrumb">
        <ol>
          <li><a href="/">Home</a><span aria-hidden="true"> / </span></li>
          <li><span aria-current="page">{{ document.title }}</span></li>
        </ol>
      </nav>
      <IkonaSectionHeading class="mt-5" :level="1" eyebrow="Customer care" :title="document.title" :intro="document.introduction" />
    </header>
    <div class="ikona-container care-contact">
      <div class="care-copy">
        <section class="care-section" aria-labelledby="care-customer">
          <h2 id="care-customer" class="ikona-h2 text-espresso">Customer care</h2>
          <form class="care-form mt-6" @submit.prevent="send">
            <IkonaField v-model="name" label="Name" autocomplete="name" :error="errors.name" />
            <IkonaField v-model="email" class="mt-4" label="Email address" type="email" autocomplete="email" :error="errors.email" />
            <IkonaField v-model="order" class="mt-4" label="Order reference" hint="Optional." />
            <IkonaField v-model="message" class="mt-4" label="Message" type="textarea" :error="errors.message" />
            <p v-if="notice" class="ikona-body mt-4 text-espresso" role="status">{{ notice }}</p>
            <p class="mt-6">
              <IkonaButton type="submit">Send message</IkonaButton>
            </p>
          </form>
        </section>
        <section class="care-section" aria-labelledby="care-orders">
          <h2 id="care-orders" class="ikona-h2 text-espresso">Order enquiries</h2>
          <p class="ikona-body mt-4 text-espresso">Whether you're awaiting your IKONA order, looking for delivery information or seeking advice on caring for your extensions, you'll find helpful information and guidance below. You can also sign in to your account to view your orders.</p>
          <ul class="care-links">
            <li v-for="link in links" :key="link.href">
              <IkonaTextLink :href="link.href">{{ link.label }}</IkonaTextLink>
            </li>
          </ul>
        </section>
        <section class="care-section" aria-labelledby="care-professional">
          <h2 id="care-professional" class="ikona-h2 text-espresso">Professional enquiries</h2>
          <p class="ikona-body mt-4 text-espresso">Are you a hair extension specialist or salon owner? Apply for IKONA Professional Access and enjoy an exclusive 10% discount across our hair extension collection once approved. Discover premium hair extensions for your clients, with professional pricing tailored to your business.</p>
          <p class="mt-4">
            <IkonaTextLink href="/professionals">Professional access</IkonaTextLink>
          </p>
        </section>
      </div>
      <figure v-if="salon" class="care-figure">
        <span class="care-figure-media">
          <IkonaPhotograph
            :src="salon.src"
            :webp="imageWebp(salon)"
            :alt="document.heroAlt"
            :width="salon.width"
            :height="salon.height"
            loading="lazy"
          />
        </span>
      </figure>
    </div>
  </article>
</template>
