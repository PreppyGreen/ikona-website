<script setup lang="ts">
import { homepage } from '#shared/content/homepage'

const developmentOpen = useDevelopmentEditorial()
const destinations = computed(() => [
  { href: '/shop', label: 'Shop' },
  { href: developmentOpen ? '/shade-match' : '/#shade-match', label: 'Shade match' },
  { href: developmentOpen ? '/journal' : '/#journal', label: 'Journal' },
  { href: developmentOpen ? '/about' : '/#story', label: 'Our story' },
])

const route = useRoute()
const open = ref(false)
const notice = ref<'search' | null>(null)
const signedIn = ref(false)
const basket = useBasket()
const menuButton = ref<HTMLButtonElement | null>(null)

const noticeCopy = {
  search: {
    title: 'Search is not published yet',
    body: 'Search does not open a results page.',
  },
} as const

const accountReturn = computed(() => {
  const params = new URLSearchParams()
  for (const key of ['shade', 'length', 'method', 'sort', 'page'] as const) {
    const value = route.query[key]
    if (typeof value === 'string' && value.length > 0) {
      params.set(key, value)
    }
  }
  const query = params.toString()
  return query ? `${route.path}?${query}` : route.path
})
const accountHref = computed(() => signedIn.value ? '/account' : `/account/login?return=${encodeURIComponent(accountReturn.value)}`)
const accountLabel = computed(() => signedIn.value ? 'My account' : 'Sign in')

function isCurrent(href: string) {
  if (href === '/shop') {
    return route.path === '/shop' || route.path.startsWith('/collections/')
  }
  if (href === '/journal') {
    return route.path === '/journal' || route.path.startsWith('/journal/')
  }
  if (href === '/professionals') {
    return route.path === '/professionals' || route.path.startsWith('/professionals/')
  }
  if (href.includes('#')) {
    const hash = href.slice(href.indexOf('#'))
    return hash.length > 1 && route.hash === hash
  }
  return route.path === href
}

function closeMenu(focusButton = false) {
  open.value = false
  if (focusButton) {
    menuButton.value?.focus()
  }
}

function openBasket() {
  closeMenu()
  basket.openDrawer()
}

const basketLabel = computed(() => basket.count.value > 0 ? `Basket, ${basket.packs.value}` : 'Basket')

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value && notice.value === null) {
    closeMenu(true)
  }
}

onMounted(async () => {
  window.addEventListener('keydown', onKeydown)
  try {
    const status = await $fetch<{ signedIn?: boolean }>('/account/presence')
    signedIn.value = status.signedIn === true
  }
  catch {
    signedIn.value = false
  }
})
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
          href="/professionals"
          class="ikona-nav-professional"
          :aria-current="isCurrent('/professionals') ? 'page' : undefined"
        >Professional access</a>
      </nav>
      <div class="ms-auto hidden items-center lg:flex">
        <IkonaButton variant="icon" class="ikona-button-icon-brand" label="Search" @click="notice = 'search'">
          <IkonaIcon name="search" />
        </IkonaButton>
        <IkonaButton variant="icon" class="ikona-button-icon-brand" :href="accountHref" :label="accountLabel">
          <IkonaIcon name="account" />
        </IkonaButton>
        <IkonaButton variant="icon" class="ikona-button-icon-brand" :label="basketLabel" @click="openBasket">
          <span class="ikona-basket-trigger">
            <IkonaIcon name="basket" />
            <span v-if="basket.count.value > 0" class="ikona-basket-count" aria-hidden="true">{{ basket.count.value }}</span>
          </span>
        </IkonaButton>
      </div>
      <div class="ms-auto flex items-center lg:hidden">
        <IkonaButton variant="icon" class="ikona-button-icon-brand" label="Search" @click="notice = 'search'">
          <IkonaIcon name="search" />
        </IkonaButton>
        <IkonaButton variant="icon" class="ikona-button-icon-brand" :href="accountHref" :label="accountLabel">
          <IkonaIcon name="account" />
        </IkonaButton>
        <IkonaButton variant="icon" class="ikona-button-icon-brand" :label="basketLabel" @click="openBasket">
          <span class="ikona-basket-trigger">
            <IkonaIcon name="basket" />
            <span v-if="basket.count.value > 0" class="ikona-basket-count" aria-hidden="true">{{ basket.count.value }}</span>
          </span>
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
        <a :href="accountHref" class="ikona-nav" @click="closeMenu()">
          {{ accountLabel }}
        </a>
        <a
          href="/professionals"
          class="ikona-nav-professional mt-4 w-full"
          :aria-current="isCurrent('/professionals') ? 'page' : undefined"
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
