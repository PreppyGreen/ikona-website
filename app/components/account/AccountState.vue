<script setup lang="ts">
defineProps<{
  pending: boolean
  error: unknown
  label: string
}>()

const emit = defineEmits<{
  retry: []
}>()

const route = useRoute()
const login = computed(() => `/account/login?return=${encodeURIComponent(route.path)}`)
</script>

<template>
  <div v-if="pending" aria-busy="true">
    <p class="sr-only">Loading {{ label }}</p>
    <IkonaSkeleton class="ikona-account-skeleton" />
    <IkonaSkeleton class="ikona-account-skeleton mt-3" />
  </div>
  <div v-else-if="accountStatus(error) === 401" class="ikona-account-panel">
    <h2 class="ikona-h3 text-espresso">Your session has ended</h2>
    <p class="ikona-body mt-3 text-ink-soft">Sign in again to view this account. Your basket is left as it is.</p>
    <IkonaButton class="mt-6" :href="login">Sign in</IkonaButton>
  </div>
  <div v-else-if="error" class="ikona-account-panel">
    <IkonaNotice tone="error">{{ label }} could not be read. Try again.</IkonaNotice>
    <IkonaButton class="mt-6" variant="outline" @click="emit('retry')">Try again</IkonaButton>
  </div>
  <slot v-else />
</template>
