<script setup lang="ts">
import { site } from '#shared/constants/site'
</script>

<template>
  <footer class="border-t border-line bg-stone">
    <div class="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-4 md:px-8">
      <div>
        <p class="font-serif text-xl tracking-[0.16em] text-burgundy uppercase">{{ site.name }}</p>
        <p class="mt-4 text-sm leading-6 text-ink-soft">
          Company details, VAT number and registered address will be published here once approved.
        </p>
      </div>
      <div>
        <h2 class="text-sm tracking-[0.14em] uppercase">Customer care</h2>
        <p class="mt-4 text-sm leading-6 text-ink-soft">Contact, delivery and returns pages are not published yet.</p>
      </div>
      <div>
        <h2 class="text-sm tracking-[0.14em] uppercase">Shopping</h2>
        <p class="mt-4 text-sm leading-6 text-ink-soft">The collection will appear here after the catalogue is confirmed.</p>
      </div>
      <div>
        <h2 class="text-sm tracking-[0.14em] uppercase">Newsletter</h2>
        <p class="mt-4 text-sm leading-6 text-ink-soft">
          The existing signup newsletter stays in its current system. This draft does not collect addresses.
        </p>
      </div>
    </div>
  </footer>
</template>
