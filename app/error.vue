<script setup lang="ts">
import type { NuxtError } from '#app'

defineProps<{ error: NuxtError }>()

function home() {
  clearError({ redirect: '/' })
}
</script>

<template>
  <div class="min-h-screen bg-ivory px-4 py-24 text-espresso">
    <main class="mx-auto max-w-3xl">
      <p class="text-xs tracking-[0.2em] text-muted uppercase">{{ error.statusCode }}</p>
      <h1 class="mt-4 font-serif text-5xl">This page is not available.</h1>
      <p class="mt-6 text-lg leading-8">
        The address may be incorrect, or the page has not been published.
      </p>
      <button
        type="button"
        class="mt-10 inline-flex min-h-11 items-center bg-burgundy px-6 text-sm text-ivory"
        @click="home"
      >
        Back to the draft homepage
      </button>
    </main>
  </div>
</template>
