<script setup lang="ts">
const route = useRoute()

const links = [
  { href: '/account', label: 'Overview', current: () => route.path === '/account' },
  { href: '/account/orders', label: 'Orders', current: () => route.path.startsWith('/account/orders') },
  { href: '/account/addresses', label: 'Addresses', current: () => route.path === '/account/addresses' },
] as const
</script>

<template>
  <article class="bg-ivory text-espresso">
    <div class="ikona-container ikona-account">
      <div class="ikona-account-layout">
        <header class="ikona-account-heading">
          <slot name="heading" />
        </header>
        <div class="ikona-account-side">
          <nav class="ikona-account-nav" aria-label="Account">
            <a
              v-for="link in links"
              :key="link.href"
              :href="link.href"
              class="ikona-account-link"
              :aria-current="link.current() ? 'page' : undefined"
            >{{ link.label }}</a>
          </nav>
          <div class="ikona-account-sign-out is-desktop">
            <IkonaButton variant="text" href="/account/logout">Sign out</IkonaButton>
          </div>
        </div>
        <div class="ikona-account-main">
          <slot />
        </div>
        <div class="ikona-account-sign-out is-mobile">
          <IkonaButton variant="text" href="/account/logout">Sign out</IkonaButton>
        </div>
      </div>
    </div>
  </article>
</template>
