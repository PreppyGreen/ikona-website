<script setup lang="ts">
defineProps<{
  title: string
  introduction: string
}>()

const delivery = [
  { id: 'options', title: 'Delivery options', body: 'Checkout shows the options available for the basket. This page does not list them.' },
  { id: 'charges', title: 'Delivery charges', body: 'The charge is calculated at checkout. A standing charge is not stated here.' },
  { id: 'dispatch', title: 'Dispatch times', body: 'A dispatch time has not been published.' },
  { id: 'tracking', title: 'Order tracking', body: 'Tracking is not described here. An account holds the orders placed with it.' },
] as const

const returns = [
  { id: 'cancellation', title: 'Cancellation rights', body: 'A cancellation period is not stated here. This page does not remove a right you already have.' },
  { id: 'returns', title: 'Returns', body: 'A returns window and the condition of returned goods are not stated here.' },
  { id: 'refunds', title: 'Refunds', body: 'A refund timing is not stated here.' },
  { id: 'faulty', title: 'Faulty or incorrect items', body: 'Goods that are faulty or not what you ordered are not given a separate process on this page.' },
] as const
</script>

<template>
  <article class="care-page editorial-page bg-ivory text-espresso">
    <header class="editorial-header ikona-container">
      <nav class="ikona-breadcrumbs" aria-label="Breadcrumb">
        <ol>
          <li><a href="/">Home</a><span aria-hidden="true"> / </span></li>
          <li><span aria-current="page">{{ title }}</span></li>
        </ol>
      </nav>
      <IkonaSectionHeading class="mt-5 max-w-3xl" :level="1" eyebrow="Customer care" :title="title" :intro="introduction" />
    </header>
    <div class="ikona-container care-delivery">
      <section class="care-section" aria-labelledby="delivery-heading">
        <h2 id="delivery-heading" class="ikona-h2 text-espresso">Delivery</h2>
        <p class="ikona-body mt-4 text-espresso">Checkout presents the delivery amount. Nothing on this page replaces that amount.</p>
        <IkonaAccordion class="mt-6" :items="[...delivery]" />
      </section>
      <section class="care-section" aria-labelledby="returns-heading">
        <h2 id="returns-heading" class="ikona-h2 text-espresso">Returns</h2>
        <p class="ikona-body mt-4 text-espresso">The returns information below is reserved for the confirmed policy. No returns promise is made here.</p>
        <IkonaAccordion class="mt-6" :items="[...returns]" />
      </section>
      <aside class="care-cta border border-line bg-stone p-6 sm:p-8" aria-labelledby="delivery-care-heading">
        <h2 id="delivery-care-heading" class="ikona-h3 text-espresso">Questions about an order</h2>
        <p class="ikona-body mt-3 text-espresso">The confirmed route for an order question is the contact page.</p>
        <p class="mt-6">
          <IkonaButton href="/contact">Contact us</IkonaButton>
        </p>
      </aside>
    </div>
  </article>
</template>
