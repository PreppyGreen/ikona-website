<script setup lang="ts">
const { announcement, refresh } = useBasket()
onMounted(() => {
  void refresh()
})
</script>

<template>
  <div class="min-h-screen bg-ivory text-espresso">
    <a
      href="#main"
      class="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:bg-ivory focus:px-4 focus:py-3 focus:text-espresso"
    >
      Skip to content
    </a>
    <SiteHeader />
    <main id="main" tabindex="-1" class="outline-none">
      <slot />
    </main>
    <SiteFooter />
    <BasketDrawer />
    <p class="sr-only" aria-live="polite">{{ announcement }}</p>
  </div>
</template>
