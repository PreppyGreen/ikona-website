<script setup lang="ts">
import '~/assets/css/admin-desk.css'
</script>

<template>
  <div class="ikona-desk">
    <a class="ikona-desk__skip" href="#desk-main">Skip to content</a>
    <header class="ikona-desk__bar">
      <p class="ikona-desk__title">IKONA Professionals</p>
      <p>Read only</p>
    </header>
    <main id="desk-main" tabindex="-1">
      <slot />
    </main>
  </div>
</template>
