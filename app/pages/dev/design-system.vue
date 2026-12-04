<script setup lang="ts">
import { socialProfiles } from '#shared/brand/social'
import { footerGroups } from '#shared/content/footer'
import { designShowcaseEnabled } from '#shared/design/showcase'

if (!designShowcaseEnabled(import.meta.dev)) {
  throw createError({ statusCode: 404, statusMessage: 'Not found' })
}

useSeoMeta({
  title: 'Design system',
  robots: 'noindex, nofollow, noarchive',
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
          Shared components for the frozen Phase 2B homepage. The homepage layout itself is not changed from this page. This page is not part of the shop.
        </p>
        <IkonaHeroHeading class="mt-10" data-hero="responsive" />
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
          <li class="bg-burgundy p-4 text-hero-ivory"><span class="ikona-small">Hero ivory</span></li>
          <li class="bg-stone p-4 text-espresso"><span class="ikona-small">Stone</span></li>
          <li class="bg-espresso p-4 text-ivory"><span class="ikona-small">Espresso</span></li>
          <li class="border border-line bg-ivory p-4 text-ink-soft"><span class="ikona-small">Secondary text</span></li>
          <li class="border border-line bg-ivory p-4"><span class="ikona-small text-error">Not for text: champagne on ivory</span></li>
        </ul>
        <div class="mt-6 grid gap-4 md:grid-cols-2">
          <div class="bg-burgundy px-6 py-8">
            <p class="ikona-eyebrow text-champagne">Champagne on burgundy</p>
            <BrandLogo class="mt-6" variant="compact" tone="champagne" />
            <BrandLogo class="mt-8" variant="stacked" tone="champagne" />
          </div>
          <div class="bg-stone px-6 py-8">
            <p class="ikona-eyebrow">Burgundy on stone</p>
            <BrandLogo class="mt-6" variant="compact" tone="burgundy" />
            <BrandLogo class="mt-8" variant="stacked" tone="burgundy" />
          </div>
        </div>
      </section>

      <section class="mt-20" aria-labelledby="type-heading">
        <IkonaSectionHeading
          id="type-heading"
          eyebrow="Type"
          title="Editorial serif, functional sans"
          intro="Cormorant Garamond sets editorial headings. The homepage hero uses Montserrat Light. Montserrat also sets body copy, navigation, buttons, and forms."
        />
        <div class="mt-8 space-y-6">
          <div class="ikona-header bg-burgundy p-6 text-champagne md:p-10" data-hero="desktop">
            <p class="ikona-eyebrow">Desktop</p>
            <IkonaHeroHeading class="mt-6" />
            <p class="ikona-hero-intro mt-5 max-w-[34rem] text-ivory">Discover a new era of hair. Beautiful length, effortless volume and a look that's unmistakably yours.</p>
            <p class="ikona-caption mt-6 text-ivory">The desktop headline breaks after hair. Where hair becomes is hero ivory. Iconic. is champagne italic.</p>
          </div>
          <div class="ikona-header max-w-sm bg-burgundy p-5 text-champagne" data-hero="mobile">
            <p class="ikona-eyebrow">Mobile</p>
            <IkonaHeroHeading class="ikona-hero-mobile mt-4" />
            <p class="ikona-caption mt-4 text-ivory">Below 48rem the headline is three lines: Where hair, becomes, then iconic.</p>
          </div>
        </div>
        <div class="mt-10 space-y-6">
          <p class="ikona-h1 text-espresso">Heading one</p>
          <p class="ikona-h2 text-espresso">Heading two</p>
          <p class="ikona-h3 text-espresso">Heading three</p>
          <p class="ikona-intro ikona-reading text-espresso">An editorial introduction stays within the reading measure.</p>
          <p class="ikona-body ikona-reading text-espresso">Body copy uses Montserrat. Long passages are not set in uppercase.</p>
          <p class="ikona-nav text-espresso">Navigation label</p>
          <p class="ikona-eyebrow text-espresso">Our philosophy</p>
          <p class="ikona-caption mt-2 text-muted">Montserrat 500. 12px below 64rem, 13px from 64rem. Uppercase, with 0.08em letter spacing and normal spaces between words.</p>
        </div>
      </section>

      <section class="mt-20" aria-labelledby="nav-heading">
        <IkonaSectionHeading
          id="nav-heading"
          eyebrow="Navigation"
          title="Header for Phase 2B"
          intro="A burgundy bar carries the official champagne logo. Consumer destinations come first. Professional access is outlined. Search, account, and basket are 44 pixel buttons with a 30 pixel icon, so the mark reads at about 18–20 pixels. These specimens do not open unpublished routes. The held states below show hover, the active route, and keyboard focus without waiting for a pointer."
        />
        <div class="ikona-header mt-8 bg-burgundy text-champagne">
          <p class="ikona-eyebrow px-6 pt-6">Desktop</p>
          <div class="flex flex-wrap items-center gap-x-8 gap-y-2 px-6 py-4">
            <BrandLogo variant="compact" tone="champagne" label="IKONA Hair" />
            <nav aria-label="Desktop header specimen" class="flex flex-wrap items-center gap-x-4">
              <button type="button" class="ikona-nav">Shop</button>
              <button type="button" class="ikona-nav">Shade match</button>
              <button type="button" class="ikona-nav">Journal</button>
              <button type="button" class="ikona-nav">Our story</button>
              <button type="button" class="ikona-nav-professional">Professional access</button>
            </nav>
            <div class="ms-auto flex items-center">
              <IkonaButton variant="icon" class="ikona-button-icon-brand" label="Search">
                <IkonaIcon name="search" />
              </IkonaButton>
              <IkonaButton variant="icon" class="ikona-button-icon-brand" label="Account">
                <IkonaIcon name="account" />
              </IkonaButton>
              <IkonaButton variant="icon" class="ikona-button-icon-brand" label="Basket">
                <IkonaIcon name="basket" />
              </IkonaButton>
            </div>
          </div>
        </div>
        <div class="ikona-header ikona-nav-specimen-mobile mt-6 w-full max-w-sm bg-burgundy text-champagne">
          <p class="ikona-eyebrow px-5 pt-6">Mobile</p>
          <div class="px-5 pb-6">
            <div class="flex items-center">
              <BrandLogo variant="compact" tone="champagne" label="IKONA Hair" />
              <div class="ms-auto flex items-center">
                <IkonaButton variant="icon" class="ikona-button-icon-brand" label="Search">
                  <IkonaIcon name="search" />
                </IkonaButton>
                <IkonaButton variant="icon" class="ikona-button-icon-brand" label="Account">
                  <IkonaIcon name="account" />
                </IkonaButton>
                <IkonaButton variant="icon" class="ikona-button-icon-brand" label="Basket">
                  <IkonaIcon name="basket" />
                </IkonaButton>
                <button type="button" class="ikona-button ikona-button-icon ikona-button-icon-brand" aria-label="Open menu">
                  <IkonaIcon name="menu" />
                </button>
              </div>
            </div>
            <nav aria-label="Mobile header specimen" class="mt-4 flex flex-col">
              <button type="button" class="ikona-nav">Shop</button>
              <button type="button" class="ikona-nav">Shade match</button>
              <button type="button" class="ikona-nav">Journal</button>
              <button type="button" class="ikona-nav">Our story</button>
              <button type="button" class="ikona-nav">Account</button>
              <button type="button" class="ikona-nav-professional mt-4 w-full">Professional access</button>
            </nav>
          </div>
        </div>
        <div class="ikona-header mt-8 bg-burgundy px-6 py-8 text-champagne">
          <p class="ikona-eyebrow">States</p>
          <div class="mt-6 grid gap-8 lg:grid-cols-3">
            <div>
              <p class="ikona-small text-ivory">Link</p>
              <ul class="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
                <li>
                  <p class="ikona-caption text-ivory">Default</p>
                  <button type="button" class="ikona-nav">Shop</button>
                </li>
                <li>
                  <p class="ikona-caption text-ivory">Hover</p>
                  <button type="button" class="ikona-nav" data-state="hover">Shop</button>
                </li>
                <li>
                  <p class="ikona-caption text-ivory">Active</p>
                  <button type="button" class="ikona-nav" data-state="active">Shop</button>
                </li>
                <li>
                  <p class="ikona-caption text-ivory">Focus</p>
                  <button type="button" class="ikona-nav" data-state="focus">Shop</button>
                </li>
              </ul>
            </div>
            <div>
              <p class="ikona-small text-ivory">Professional access</p>
              <ul class="mt-3 flex flex-col items-start gap-3">
                <li>
                  <p class="ikona-caption text-ivory">Default</p>
                  <button type="button" class="ikona-nav-professional">Professional access</button>
                </li>
                <li>
                  <p class="ikona-caption text-ivory">Hover</p>
                  <button type="button" class="ikona-nav-professional" data-state="hover">Professional access</button>
                </li>
                <li>
                  <p class="ikona-caption text-ivory">Focus</p>
                  <button type="button" class="ikona-nav-professional" data-state="focus">Professional access</button>
                </li>
              </ul>
            </div>
            <div>
              <p class="ikona-small text-ivory">Header icon</p>
              <ul class="mt-3 flex items-center gap-4">
                <li>
                  <p class="ikona-caption text-ivory">Default</p>
                  <IkonaButton variant="icon" class="ikona-button-icon-brand" label="Search specimen">
                    <IkonaIcon name="search" />
                  </IkonaButton>
                </li>
                <li>
                  <p class="ikona-caption text-ivory">Hover</p>
                  <IkonaButton variant="icon" class="ikona-button-icon-brand" data-state="hover" label="Search hover specimen">
                    <IkonaIcon name="search" />
                  </IkonaButton>
                </li>
                <li>
                  <p class="ikona-caption text-ivory">Focus</p>
                  <IkonaButton variant="icon" class="ikona-button-icon-brand" data-state="focus" label="Search focus specimen">
                    <IkonaIcon name="search" />
                  </IkonaButton>
                </li>
              </ul>
            </div>
          </div>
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
            <IkonaIcon name="search" />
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

      <section class="mt-20" aria-labelledby="footer-heading">
        <IkonaSectionHeading
          id="footer-heading"
          eyebrow="Footer"
          title="Shared storefront footer"
          intro="The shared footer follows this page. Social icons use the official profiles. A missing page opens a notice."
        />
        <div class="mt-8 bg-stone p-6">
          <ul class="flex flex-wrap items-end gap-6">
            <li v-for="profile in socialProfiles" :key="profile.id">
              <p class="ikona-caption text-espresso">{{ profile.label.replace('Follow IKONA on ', '') }}</p>
              <a class="ikona-footer-social" :href="profile.href" target="_blank" rel="noopener noreferrer">
                <IkonaIcon :name="profile.id" />
                <span class="sr-only">{{ profile.label }}, opens in a new tab</span>
              </a>
            </li>
            <li>
              <p class="ikona-caption text-espresso">Hover</p>
              <a class="ikona-footer-social" data-state="hover" :href="socialProfiles[0].href" target="_blank" rel="noopener noreferrer">
                <IkonaIcon name="instagram" />
                <span class="sr-only">Follow IKONA on Instagram, hover specimen</span>
              </a>
            </li>
            <li>
              <p class="ikona-caption text-espresso">Focus</p>
              <a class="ikona-footer-social" data-state="focus" :href="socialProfiles[0].href" target="_blank" rel="noopener noreferrer">
                <IkonaIcon name="instagram" />
                <span class="sr-only">Follow IKONA on Instagram, focus specimen</span>
              </a>
            </li>
          </ul>
        </div>
        <ul class="mt-8 grid gap-6 lg:grid-cols-3">
          <li v-for="group in footerGroups" :key="group.id">
            <h3 class="ikona-h6 text-burgundy">{{ group.title }}</h3>
            <p class="ikona-small mt-2 text-espresso">{{ group.links.map(link => link.label).join(', ') }}</p>
          </li>
        </ul>
        <p class="ikona-small mt-6 text-ink-soft">
          Official profiles: {{ socialProfiles.map(profile => profile.label.replace('Follow IKONA on ', '')).join(', ') }}.
        </p>
        <IkonaTextLink class="mt-4" href="#site-footer">Review the shared footer</IkonaTextLink>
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
