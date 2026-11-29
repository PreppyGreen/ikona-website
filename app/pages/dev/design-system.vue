<script setup lang="ts">
import { designShowcaseEnabled } from '#shared/design/showcase'

if (!designShowcaseEnabled(import.meta.dev)) {
  throw createError({ statusCode: 404, statusMessage: 'Not found' })
}

useSeoMeta({
  title: 'Design system',
  robots: 'noindex, nofollow',
})

const shades = [
  { code: '001', name: 'Espresso' },
  { code: '002', name: 'Dark Chocolate' },
  { code: '003', name: 'Chestnut' },
  { code: '004', name: 'Caramel' },
  { code: '005', name: 'Honey Blonde' },
  { code: '006', name: 'Champagne Blonde' },
]
const lengths = [
  { value: '20', label: '20 inch' },
  { value: '22', label: '22 inch' },
  { value: '24', label: '24 inch' },
]

const shade = ref('001')
const length = ref('20')
const quantity = ref(1)
const salonName = ref('')
const contactEmail = ref('')
const updates = ref(false)
const applicationMethod = ref('weft')
const dialogOpen = ref(false)
const drawerOpen = ref(false)
const toastOpen = ref(false)
const loading = ref(false)

const summary = [
  { label: 'Subtotal', value: '£375.00 fixture' },
  { label: 'Delivery', value: 'Shown by Shopify at checkout' },
  { label: 'Total', value: 'Supplied by Shopify' },
]

const guidance = [
  { id: 'application', title: 'Application', body: 'Application guidance will be written and approved before it is published.' },
  { id: 'aftercare', title: 'Aftercare', body: 'Aftercare guidance will be written and approved before it is published.' },
  { id: 'delivery', title: 'Delivery and returns', body: 'Delivery and returns terms will be published from the approved policy, not from this preview.' },
]

function showLoading() {
  loading.value = true
  window.setTimeout(() => {
    loading.value = false
  }, 600)
}
</script>

<template>
  <article class="bg-canvas text-ink">
    <header class="bg-brand text-ivory">
      <div class="ikona-container py-16 md:py-24">
        <p class="ikona-eyebrow text-champagne">Development preview</p>
        <h1 class="ikona-display mt-4 max-w-4xl text-ivory">Design system</h1>
        <p class="ikona-intro mt-6 max-w-3xl text-ivory">
          Tokens and shared components for the IKONA storefront. This page is not part of the shop.
        </p>
      </div>
    </header>

    <div class="ikona-container py-12">
      <p class="ikona-body ikona-reading text-espresso">
        Prices shown here are layout fixtures. Shopify remains the source of every selling price. The page does not calculate a professional price and it does not start a checkout.
      </p>

      <section class="mt-16" aria-labelledby="colour-heading">
        <IkonaSectionHeading
          id="colour-heading"
          eyebrow="Colour"
          title="Brand and semantic tokens"
          intro="Burgundy and champagne lead brand sections. Ivory leads shopping and reading."
        />
        <ul class="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          <li class="bg-burgundy p-4 text-ivory"><span class="ikona-small">Burgundy</span></li>
          <li class="bg-burgundy-deep p-4 text-champagne"><span class="ikona-small">Deep burgundy</span></li>
          <li class="bg-champagne p-4 text-burgundy-deep"><span class="ikona-small">Champagne</span></li>
          <li class="border border-line bg-ivory p-4 text-espresso"><span class="ikona-small">Ivory</span></li>
          <li class="bg-stone p-4 text-espresso"><span class="ikona-small">Stone</span></li>
          <li class="bg-espresso p-4 text-ivory"><span class="ikona-small">Espresso</span></li>
          <li class="border border-line bg-ivory p-4 text-ink-soft"><span class="ikona-small">Secondary text</span></li>
          <li class="border border-line bg-ivory p-4"><span class="ikona-small text-error">Not for text: champagne on ivory</span></li>
        </ul>
        <div class="mt-6 bg-burgundy px-6 py-8">
          <p class="ikona-eyebrow text-champagne">Logo file outstanding</p>
          <p class="ikona-caption mt-3 text-ivory">The official champagne logo on burgundy will replace this specimen.</p>
        </div>
      </section>

      <section class="mt-20" aria-labelledby="type-heading">
        <IkonaSectionHeading id="type-heading" eyebrow="Type" title="Editorial serif, functional sans" />
        <div class="mt-8 space-y-6">
          <p class="ikona-display text-espresso">Where hair becomes iconic.</p>
          <p class="ikona-h1 text-espresso">Heading one</p>
          <p class="ikona-h2 text-espresso">Heading two</p>
          <p class="ikona-h3 text-espresso">Heading three</p>
          <p class="ikona-intro ikona-reading text-espresso">An editorial introduction stays within the reading measure.</p>
          <p class="ikona-body ikona-reading text-espresso">Body copy uses the sans token. Long passages are not set in uppercase.</p>
          <p class="ikona-eyebrow text-espresso">Eyebrow label</p>
        </div>
      </section>

      <section class="mt-20" aria-labelledby="action-heading">
        <IkonaSectionHeading id="action-heading" eyebrow="Actions" title="Buttons and links" />
        <div class="mt-8 flex flex-col gap-4 bg-burgundy p-6 md:flex-row md:items-center">
          <IkonaButton variant="champagne">Shop collections</IkonaButton>
          <IkonaButton variant="inverse">Professional access</IkonaButton>
        </div>
        <div class="mt-4 flex flex-col gap-4 md:flex-row md:items-center">
          <IkonaButton>Add to basket</IkonaButton>
          <IkonaButton variant="outline">Continue shopping</IkonaButton>
          <IkonaButton variant="text">View details</IkonaButton>
          <IkonaButton variant="icon" label="Search">
            <span aria-hidden="true">⌕</span>
          </IkonaButton>
          <IkonaTextLink href="#commerce-heading">Basket details</IkonaTextLink>
        </div>
        <div class="mt-4 flex flex-col gap-4 md:max-w-sm">
          <IkonaButton full-width :loading="loading" @click="showLoading">Save details</IkonaButton>
          <IkonaButton disabled>Unavailable</IkonaButton>
        </div>
      </section>

      <section id="commerce-heading" class="mt-20" aria-labelledby="commerce-title">
        <IkonaSectionHeading
          id="commerce-title"
          eyebrow="Ecommerce"
          title="Product, price, and basket"
          intro="Retail and professional customers share these components. The professional amount is passed in. It is not calculated here."
        />
        <div class="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          <IkonaProductCard title="IKONA Genius Weft" summary="Weft" pack-weight="85 g">
            <template #price>
              <IkonaPrice amount="375.00" />
              <IkonaStock class="mt-2" status="in-stock" />
            </template>
          </IkonaProductCard>
          <IkonaProductCard title="IKONA Genius Weft" summary="Professional fixture" pack-weight="85 g">
            <template #price>
              <IkonaPrice professional amount="337.50" retail-amount="375.00" />
              <IkonaStock class="mt-2" status="low-stock" />
            </template>
          </IkonaProductCard>
          <IkonaProductCard title="IKONA Nanos" summary="Nano" pack-weight="50 g">
            <template #price>
              <IkonaStock status="out-of-stock" />
            </template>
            <IkonaButton disabled full-width>Out of stock</IkonaButton>
          </IkonaProductCard>
        </div>

        <div class="mt-10 grid gap-10 lg:grid-cols-2">
          <IkonaShadeSelector v-model="shade" :options="shades" />
          <div class="space-y-8">
            <IkonaLengthSelector v-model="length" :options="lengths" />
            <IkonaQuantity v-model="quantity" />
          </div>
        </div>

        <div class="relative mt-10 max-h-80 overflow-auto border border-line">
          <div class="h-64 p-4">
            <p class="ikona-small text-ink-soft">The primary action stays within reach on a tall product description.</p>
          </div>
          <div class="ikona-sticky-action">
            <IkonaButton full-width>Add to basket</IkonaButton>
          </div>
        </div>

        <div class="mt-10 grid gap-8 lg:grid-cols-[1.4fr_0.8fr]">
          <div>
            <IkonaBasketLine
              title="IKONA Genius Weft"
              shade="Espresso"
              length="20 inch"
              :quantity="quantity"
              amount="£375.00 fixture"
            />
            <div class="mt-8">
              <IkonaEmpty
                title="Your basket is empty"
                description="Products will appear here after they are added from a published collection."
              />
            </div>
          </div>
          <div class="border border-line bg-ivory p-6">
            <h3 class="ikona-h4 text-espresso">Order summary</h3>
            <IkonaSummary class="mt-4" :rows="summary" />
            <IkonaButton class="mt-6" full-width @click="toastOpen = true">Checkout</IkonaButton>
            <p class="ikona-caption mt-3 text-ink-soft">Checkout stays on Shopify. This button does not take a payment.</p>
          </div>
        </div>
      </section>

      <section class="mt-20" aria-labelledby="form-heading">
        <IkonaSectionHeading
          id="form-heading"
          eyebrow="Account"
          title="Forms and professional access"
          intro="These fields are specimens. This preview does not submit an application or collect an address."
        />
        <form class="mt-8 grid max-w-xl gap-6" @submit.prevent>
          <IkonaField v-model="salonName" label="Salon name" error="Enter a salon name." autocomplete="organization" />
          <IkonaField v-model="contactEmail" label="Email" type="email" hint="Used only as a field specimen." autocomplete="email" />
          <IkonaField label="Evidence" type="file" hint="No file is uploaded from this preview." />
          <IkonaField
            label="Preferred contact"
            type="select"
            :options="[{ value: 'email', label: 'Email' }, { value: 'phone', label: 'Phone' }]"
          />
          <IkonaChoice v-model="updates" label="Send the approved newsletter through the existing signup service" />
          <fieldset>
            <legend class="ikona-label text-espresso">Application method</legend>
            <div class="mt-3 flex flex-col gap-3">
              <IkonaChoice v-model="applicationMethod" kind="radio" name="application-method" value="weft" label="Weft" />
              <IkonaChoice v-model="applicationMethod" kind="radio" name="application-method" value="nano" label="Nano" />
            </div>
          </fieldset>
          <IkonaButton type="submit">Apply for access</IkonaButton>
        </form>
        <div class="mt-8 flex flex-col gap-3">
          <IkonaEligibility :eligible="true" />
          <IkonaEligibility :eligible="false" />
          <IkonaNotice tone="success">The specimen was accepted locally and was not sent.</IkonaNotice>
          <IkonaNotice tone="warning">Check the salon details before a real application exists.</IkonaNotice>
          <IkonaNotice tone="error">The application was not sent.</IkonaNotice>
          <IkonaNotice tone="information">Professional eligibility is read from Shopify for the signed-in customer.</IkonaNotice>
        </div>
      </section>

      <section class="mt-20" aria-labelledby="feedback-heading">
        <IkonaSectionHeading id="feedback-heading" eyebrow="Feedback" title="Status, disclosure, and dialogs" />
        <div class="mt-8 space-y-8">
          <div aria-busy="true" aria-label="Loading specimen">
            <IkonaSkeleton class="h-24 w-full max-w-md" />
          </div>
          <IkonaAccordion :items="guidance" />
          <div class="flex flex-col gap-4 sm:flex-row">
            <IkonaButton variant="outline" @click="dialogOpen = true">Open example dialog</IkonaButton>
            <IkonaButton variant="outline" @click="drawerOpen = true">Open example drawer</IkonaButton>
          </div>
        </div>
      </section>
    </div>

    <IkonaDialog :open="dialogOpen" title="Shade guidance" @close="dialogOpen = false">
      <p>Shade guidance will link to an approved guide. It is not an automated matcher.</p>
    </IkonaDialog>
    <IkonaDialog :open="drawerOpen" placement="end" title="Basket preview" @close="drawerOpen = false">
      <p>A mobile basket drawer uses this panel. It does not create a Shopify basket.</p>
    </IkonaDialog>
    <IkonaToast
      :open="toastOpen"
      message="Checkout remains on Shopify. No payment was started."
      @close="toastOpen = false"
    />
  </article>
</template>
