<script setup lang="ts">
import type { ProfessionalAccountLine } from '#shared/shopify/professional-application'

const developmentOpen = useDevelopmentEditorial()
const supportOpen = ref(false)

withDefaults(defineProps<{
  body: string
  href?: string
  label?: string
  details: ProfessionalAccountLine[]
  support?: boolean
  showBody?: boolean
}>(), {
  href: '',
  label: '',
  support: false,
  showBody: true,
})
</script>

<template>
  <p v-if="showBody" class="ikona-body mt-4 text-ink-soft">{{ body }}</p>
  <dl v-if="details.length > 0" class="ikona-account-details">
    <div v-for="detail in details" :key="detail.label">
      <dt>{{ detail.label }}</dt>
      <dd>{{ detail.value }}</dd>
    </div>
  </dl>
  <a v-if="href && label" class="ikona-text-link mt-4" :href="href">{{ label }}</a>
  <a v-if="support && developmentOpen" class="ikona-text-link mt-4" href="/contact">Contact us</a>
  <button v-else-if="support" type="button" class="ikona-text-link mt-4" @click="supportOpen = true">Contact us</button>
  <IkonaDialog :open="supportOpen" title="Contact us is not published yet" @close="supportOpen = false">
    <p>Contact us does not open a further page. The public contact page has not been published.</p>
  </IkonaDialog>
</template>
