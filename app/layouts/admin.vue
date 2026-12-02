<script setup lang="ts">
import '~/assets/css/admin-desk.css'

const config = useRuntimeConfig()
const route = useRoute()
const clientId = String(config.public.shopifyAdminClientId ?? '')
const embedded = computed(() => clientId.length > 0 && typeof route.query.host === 'string')
useHead({
  meta: computed(() => embedded.value ? [{ name: 'shopify-api-key', content: clientId }] : []),
  script: computed(() => embedded.value
    ? [{
        src: 'https://cdn.shopify.com/shopifycloud/app-bridge.js',
        key: 'shopify-app-bridge',
        tagPosition: 'head',
        async: false,
        defer: false,
      }]
    : []),
})
useDeskSession()

onMounted(() => {
  for (const src of [
    'https://cdn.shopify.com/shopifycloud/polaris-2.js',
  ]) {
    if (document.querySelector(`script[src="${src}"]`)) {
      continue
    }
    const script = document.createElement('script')
    script.src = src
    script.defer = true
    document.head.appendChild(script)
  }
})
</script>

<template>
  <div class="ikona-desk">
    <a class="ikona-desk__skip" href="#desk-main">Skip to content</a>
    <header class="ikona-desk__bar">
      <p v-if="!embedded" class="ikona-desk__title">IKONA Professionals</p>
      <p>Development store</p>
    </header>
    <main id="desk-main" tabindex="-1">
      <slot />
    </main>
  </div>
</template>
