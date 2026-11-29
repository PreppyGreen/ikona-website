<script setup lang="ts">
const open = ref(false)
const items = ['Shop', 'Shade Match', 'Professionals', 'The Journal', 'Our Story']

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    open.value = false
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <header class="sticky top-0 z-30 border-b border-line bg-ivory">
    <p class="bg-burgundy-deep px-4 py-2 text-center text-xs tracking-[0.16em] text-champagne uppercase">
      Draft preview. Copy and the catalogue are not yet approved.
    </p>
    <div class="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 py-5 md:px-8">
      <a href="/" class="font-serif text-2xl tracking-[0.18em] text-burgundy uppercase">IKONA</a>
      <nav aria-label="Primary" class="hidden md:block">
        <ul class="flex items-center gap-8 text-sm tracking-wide">
          <li v-for="item in items" :key="item">
            <span>{{ item }}</span>
          </li>
        </ul>
        <p class="sr-only">
          These sections are not published yet.
        </p>
      </nav>
      <div class="hidden items-center gap-6 text-sm md:flex">
        <span>Search</span>
        <span>Account</span>
        <span>Basket</span>
      </div>
      <button
        type="button"
        class="inline-flex min-h-11 min-w-11 items-center justify-center border border-line px-3 text-sm md:hidden"
        :aria-expanded="open"
        aria-controls="mobile-navigation"
        @click="open = !open"
      >
        {{ open ? 'Close menu' : 'Open menu' }}
      </button>
    </div>
    <nav
      v-show="open"
      id="mobile-navigation"
      aria-label="Mobile"
      class="border-t border-line px-4 py-4 md:hidden"
    >
      <ul class="space-y-3 text-base">
        <li v-for="item in items" :key="item">
          <span>{{ item }}</span>
        </li>
        <li>Search</li>
        <li>Account</li>
        <li>Basket</li>
      </ul>
    </nav>
  </header>
</template>
