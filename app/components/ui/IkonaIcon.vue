<script setup lang="ts">
defineProps<{
  name: 'search' | 'account' | 'basket' | 'menu' | 'close' | 'instagram' | 'facebook' | 'tiktok' | 'quality' | 'beauty' | 'expertise' | 'pricing' | 'methods' | 'creative' | 'wheel' | 'shade'
}>()
</script>

<template>
  <svg v-if="name === 'search'" viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="ikona-icon">
    <circle cx="11" cy="11" r="6.25" />
    <path d="M15.8 15.8 20 20" />
  </svg>
  <svg v-else-if="name === 'account'" viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="ikona-icon">
    <circle cx="12" cy="8" r="3.25" />
    <path d="M5.75 19.25c1.15-2.9 3.3-4.25 6.25-4.25s5.1 1.35 6.25 4.25" />
  </svg>
  <svg v-else-if="name === 'instagram'" viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="ikona-icon">
    <rect x="3.25" y="3.25" width="17.5" height="17.5" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
  </svg>
  <svg v-else-if="name === 'facebook'" viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="ikona-icon ikona-icon-filled">
    <path d="M14.2 8.2h2.1V5.4h-2.1c-2.15 0-3.7 1.55-3.7 3.7v1.7H8.4v2.7h2.1V20h2.8v-6.5h2.15l.55-2.7h-2.7V9.2c0-.6.35-1 1-1z" />
  </svg>
  <svg v-else-if="name === 'tiktok'" viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="ikona-icon ikona-icon-filled">
    <path d="M14.4 3.2c.35 2.15 1.55 3.55 3.6 3.9v2.45a6.7 6.7 0 0 1-3.6-1.05v6.05a5.15 5.15 0 1 1-5.15-5.15c.28 0 .55.02.82.07v2.55a2.65 2.65 0 1 0 1.85 2.5V3.2h2.48Z" />
  </svg>
  <svg v-else-if="name === 'quality'" viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="ikona-icon ikona-icon-facet">
    <path d="M12 3.15 18.9 9.2 12 20.85 5.1 9.2Z" />
    <path d="M5.1 9.2h13.8" />
    <path d="M8.55 9.2 12 4.85 15.45 9.2" />
    <path d="M9.15 9.2 12 16.7 14.85 9.2" />
  </svg>
  <svg v-else-if="name === 'beauty'" viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="ikona-icon">
    <path d="M5.4 3.7c2.15 2.7 1.9 4.55.35 7.35-1.6 2.9-1.35 5.05.75 9.15" />
    <path d="M11.15 3.05c2.15 2.85 1.9 4.8.35 7.7-1.6 3-1.3 5.3.8 9.7" />
    <path d="M16.9 3.7c2.15 2.7 1.9 4.55.35 7.35-1.6 2.9-1.35 5.05.75 9.15" />
  </svg>
  <svg v-else-if="name === 'expertise'" viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="ikona-icon">
    <circle cx="6.62" cy="5.83" r="2.05" />
    <circle cx="6.62" cy="18.17" r="2.05" />
    <path d="M8.15 7.2 18.9 16.8" />
    <path d="M8.15 16.8 18.9 7.2" />
    <circle cx="13.53" cy="12" r="0.7" fill="currentColor" stroke="none" />
  </svg>
  <svg v-else-if="name === 'pricing'" viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="ikona-icon">
    <circle cx="8.2" cy="8.2" r="2.15" />
    <circle cx="15.8" cy="15.8" r="2.15" />
    <path d="M17.1 6.7 6.9 17.3" />
  </svg>
  <svg v-else-if="name === 'methods'" viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="ikona-icon">
    <path d="M4.6 8.1c2.35-.8 4.65-.8 7.2 0s4.85.8 7.2 0" />
    <path d="M4.6 12c2.35-.8 4.65-.8 7.2 0s4.85.8 7.2 0" />
    <path d="M4.6 15.9c2.35-.8 4.65-.8 7.2 0s4.85.8 7.2 0" />
  </svg>
  <svg v-else-if="name === 'wheel'" viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="ikona-icon">
    <circle cx="12" cy="12" r="7.5" />
    <circle cx="12" cy="12" r="2.4" />
    <path d="M12 4.5v15" />
    <path d="M4.5 12h15" />
    <path d="M6.7 6.7 17.3 17.3" />
    <path d="M17.3 6.7 6.7 17.3" />
  </svg>
  <svg v-else-if="name === 'shade'" viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="ikona-icon">
    <circle cx="12" cy="12" r="7.5" />
    <path d="M8.1 8.4c1.7 1.6 1.55 2.8.2 4.5-1.15 1.5-.95 2.7.55 4.5" />
  </svg>
  <svg v-else-if="name === 'creative'" viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="ikona-icon">
    <path d="M4.4 15.6c1.7-5.2 3.7-7.5 6.2-7.5 2.1 0 2.5 2.7 4.1 2.7 1.9 0 2.6-4.6 4.9-4.6" />
  </svg>
  <svg v-else-if="name === 'menu'" viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="ikona-icon">
    <path d="M4 7h16" />
    <path d="M4 12h16" />
    <path d="M4 17h16" />
  </svg>
  <svg v-else-if="name === 'close'" viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="ikona-icon">
    <path d="M6 6 18 18" />
    <path d="M18 6 6 18" />
  </svg>
  <svg v-else viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="ikona-icon">
    <path d="M6.75 8.5h10.5l-.85 10.25H7.6L6.75 8.5Z" />
    <path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" />
  </svg>
</template>
