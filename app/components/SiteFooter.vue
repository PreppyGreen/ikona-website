<script setup lang="ts">
import { socialProfiles } from '#shared/brand/social'
import { developmentPlannedPaths } from '#shared/editorial/development'
import { company, footerGroups, footerHref, legalHref, legalLinks, strapline, type FooterDestination } from '#shared/content/footer'

const year = new Date().getFullYear()
const openPaths = useDevelopmentEditorial()
  ? new Set([...developmentPlannedPaths(), '/account', '/shade-match'])
  : null

function hrefFor(link: FooterDestination) {
  return footerHref(link, openPaths)
}
const unpublished = ref<string | null>(null)
const consent = ref(false)
const openGroups = ref<string[]>([])
const companyIdentity = computed(() => {
  const jurisdiction = company.jurisdiction.replace(/\.$/, '')
  return `${company.legalName} · ${jurisdiction} · Company No. ${company.companyNumber}`
})

function openCookiePreferences() {
  consent.value = true
}

function isOpen(id: string) {
  return openGroups.value.includes(id)
}

function toggleGroup(id: string) {
  openGroups.value = isOpen(id)
    ? openGroups.value.filter(group => group !== id)
    : [...openGroups.value, id]
}
</script>

<template>
  <footer id="site-footer" class="ikona-footer">
    <div class="ikona-container ikona-footer-inner">
      <div class="ikona-footer-columns">
        <div class="ikona-footer-brand">
          <a href="/" class="ikona-footer-logo-link">
            <BrandLogo variant="stacked" tone="burgundy" label="" />
            <span class="sr-only">IKONA Hair, home</span>
          </a>
          <p class="ikona-footer-strapline">{{ strapline }}</p>
          <ul class="ikona-footer-socials">
            <li v-for="profile in socialProfiles" :key="profile.id">
              <a
                class="ikona-footer-social"
                :href="profile.href"
                target="_blank"
                rel="noopener noreferrer"
              >
                <IkonaIcon :name="profile.id" />
                <span class="sr-only">{{ profile.label }}, opens in a new tab</span>
              </a>
            </li>
          </ul>
        </div>

        <div class="ikona-footer-desktop">
          <nav v-for="group in footerGroups" :key="group.id" :aria-label="group.title">
            <h2 class="ikona-h6 ikona-footer-heading">{{ group.title }}</h2>
            <ul class="ikona-footer-links">
              <li v-for="link in group.links" :key="link.label">
                <a v-if="hrefFor(link)" class="ikona-footer-link" :href="hrefFor(link)">{{ link.label }}</a>
                <button v-else type="button" class="ikona-footer-link" @click="unpublished = link.label">
                  {{ link.label }}
                </button>
              </li>
            </ul>
          </nav>
        </div>

        <div class="ikona-footer-mobile">
          <div v-for="group in footerGroups" :key="group.id" class="ikona-footer-group">
            <h2 class="ikona-footer-heading">
              <button
                type="button"
                class="ikona-footer-disclosure"
                :aria-expanded="isOpen(group.id)"
                :aria-controls="`footer-${group.id}`"
                @click="toggleGroup(group.id)"
              >
                {{ group.title }}
                <span aria-hidden="true">{{ isOpen(group.id) ? '−' : '+' }}</span>
              </button>
            </h2>
            <ul v-show="isOpen(group.id)" :id="`footer-${group.id}`" class="ikona-footer-links">
              <li v-for="link in group.links" :key="link.label">
                <a v-if="hrefFor(link)" class="ikona-footer-link" :href="hrefFor(link)">{{ link.label }}</a>
                <button v-else type="button" class="ikona-footer-link" @click="unpublished = link.label">
                  {{ link.label }}
                </button>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div class="ikona-footer-legal">
        <ul class="ikona-footer-legal-links">
          <li v-for="link in legalLinks" :key="link.id">
            <a
              v-if="legalHref(link, openPaths)"
              class="ikona-footer-link ikona-footer-legal-link"
              :href="legalHref(link, openPaths)"
            >
              {{ link.label }}
            </a>
            <button
              v-else-if="link.id === 'consent'"
              type="button"
              class="ikona-footer-link ikona-footer-legal-link"
              @click="openCookiePreferences"
            >
              {{ link.label }}
            </button>
            <button
              v-else
              type="button"
              class="ikona-footer-link ikona-footer-legal-link"
              @click="unpublished = link.label"
            >
              {{ link.label }}
            </button>
          </li>
        </ul>
        <div class="ikona-footer-company">
          <p>{{ companyIdentity }}</p>
          <p v-if="company.vatNumber">VAT registration number {{ company.vatNumber }}.</p>
        </div>
        <p class="ikona-footer-copy">© {{ year }} {{ company.legalName }}. All rights reserved.</p>
      </div>
    </div>

    <IkonaDialog
      :open="unpublished !== null"
      :title="unpublished ? `${unpublished} is not published yet` : 'Not published'"
      @close="unpublished = null"
    >
      <p>{{ unpublished ? `${unpublished} does not open a further page.` : '' }}</p>
    </IkonaDialog>
    <IkonaDialog :open="consent" title="Cookie preferences" @close="consent = false">
      <p>Consent settings are not available yet.</p>
    </IkonaDialog>
  </footer>
</template>
