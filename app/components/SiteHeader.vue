<script setup lang="ts">
import { homepage } from '#shared/content/homepage'

const destinations = [
  { href: '/shop', label: 'Shop' },
  { href: '/#shade-match', label: 'Shade match' },
  { href: '/#journal', label: 'Journal' },
  { href: '/#story', label: 'Our story' },
] as const

const route = useRoute()
const open = ref(false)
const notice = ref<'search' | 'account' | 'basket' | null>(null)
const menuButton = ref<HTMLButtonElement | null>(null)

const noticeCopy = {
  search: {
    title: 'Search is not published yet',
    body: 'Search does not open a results page.',
  },
  account: {
    title: 'Account is not published yet',
    body: 'Account does not open a customer page.',
  },
  basket: {
    title: 'Basket is not published yet',
    body: 'Basket does not open a basket page.',
  },
} as const

function isCurrent(href: string) {
  if (href === '/shop') {
    return route.path === '/shop' || route.path.startsWith('/collections/')
  }
  const hash = href.slice(href.indexOf('#'))
  return hash.length > 1 && route.hash === hash
}

function closeMenu(focusButton = false) {
  open.value = false
  if (focusButton) {
    menuButton.value?.focus()
  }
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value && notice.value === null) {
    closeMenu(true)
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <header class="ikona-header sticky top-0 z-30 bg-burgundy text-champagne">
    <p class="bg-burgundy-deep px-4 py-2 text-center">
      <span class="ikona-eyebrow">{{ homepage.announcement }}</span>
    </p>
    <div class="ikona-container flex items-center gap-3 py-3 lg:gap-6">
      <a href="/" class="ikona-logo-slot">
        <BrandLogo variant="compact" tone="champagne" label="" />
        <span class="sr-only">IKONA Hair, home</span>
      </a>
      <nav aria-label="Primary" class="hidden items-center gap-4 lg:flex">
        <a
          v-for="item in destinations"
          :key="item.href"
          :href="item.href"
          class="ikona-nav"
          :aria-current="isCurrent(item.href) ? 'page' : undefined"
        >{{ item.label }}</a>
        <a
          href="/#professional"
          class="ikona-nav-professional"
          :aria-current="isCurrent('/#professional') ? 'page' : undefined"
        >Professional access</a>
      </nav>
      <div class="ms-auto hidden items-center lg:flex">
        <IkonaButton variant="icon" class="ikona-button-icon-brand" label="Search" @click="notice = 'search'">
          <IkonaIcon name="search" />
        </IkonaButton>
        <IkonaButton variant="icon" class="ikona-button-icon-brand" label="Account" @click="notice = 'account'">
          <IkonaIcon name="account" />
        </IkonaButton>
        <IkonaButton variant="icon" class="ikona-button-icon-brand" label="Basket" @click="notice = 'basket'">
          <IkonaIcon name="basket" />
        </IkonaButton>
      </div>
      <div class="ms-auto flex items-center lg:hidden">
        <IkonaButton variant="icon" class="ikona-button-icon-brand" label="Search" @click="notice = 'search'">
          <IkonaIcon name="search" />
        </IkonaButton>
        <IkonaButton variant="icon" class="ikona-button-icon-brand" label="Account" @click="notice = 'account'">
          <IkonaIcon name="account" />
        </IkonaButton>
        <IkonaButton variant="icon" class="ikona-button-icon-brand" label="Basket" @click="notice = 'basket'">
          <IkonaIcon name="basket" />
        </IkonaButton>
        <button
          ref="menuButton"
          type="button"
          class="ikona-button ikona-button-icon ikona-button-icon-brand ikona-menu-button"
          :aria-expanded="open"
          aria-controls="mobile-navigation"
          :aria-label="open ? 'Close menu' : 'Open menu'"
          @click="open = !open"
        >
          <IkonaIcon :name="open ? 'close' : 'menu'" />
        </button>
      </div>
    </div>
    <nav
      v-show="open"
      id="mobile-navigation"
      aria-label="Mobile"
      class="ikona-mobile-nav lg:hidden"
    >
      <div class="flex flex-col">
        <a
          v-for="item in destinations"
          :key="item.href"
          :href="item.href"
          class="ikona-nav"
          :aria-current="isCurrent(item.href) ? 'page' : undefined"
          @click="closeMenu()"
        >
          {{ item.label }}
        </a>
        <button type="button" class="ikona-nav" @click="closeMenu(); notice = 'account'">
          Account
        </button>
        <a
          href="/#professional"
          class="ikona-nav-professional mt-4 w-full"
          :aria-current="isCurrent('/#professional') ? 'page' : undefined"
          @click="closeMenu()"
        >
          Professional access
        </a>
      </div>
    </nav>
    <IkonaDialog
      :open="notice !== null"
      :title="notice ? noticeCopy[notice].title : 'Not published'"
      @close="notice = null"
    >
      <p>{{ notice ? noticeCopy[notice].body : '' }}</p>
    </IkonaDialog>
  </header>
</template>
