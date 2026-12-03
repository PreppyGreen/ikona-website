<script setup lang="ts">
import { EXTENSION_METHODS, PROFESSIONAL_TYPES } from '#shared/shopify/professional-application'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  firstName: string
  lastName: string
  email: string
  errors: Record<string, string>
  submitting: boolean
}>()

const emit = defineEmits<{
  save: [value: {
    firstName: string
    lastName: string
    businessName: string
    professionalType: string
    postcode: string
    methods: string[]
    instagram: string
    website: string
    declaration: boolean
  }]
}>()

const developmentOpen = useDevelopmentEditorial()
const firstName = ref(props.firstName)
const lastName = ref(props.lastName)
const businessName = ref('')
const professionalType = ref('')
const postcode = ref('')
const methods = ref<string[]>([])
const instagram = ref('')
const website = ref('')
const declaration = ref(false)
const privacy = ref(false)

const emailParts = computed(() => props.email.split(/([.@])/))

watch(() => props.firstName, (value) => {
  firstName.value = value
})
watch(() => props.lastName, (value) => {
  lastName.value = value
})

function toggleMethod(method: string, checked: boolean | string) {
  const selected = checked === true
  methods.value = selected
    ? [...methods.value, method]
    : methods.value.filter(item => item !== method)
}

function onSubmit(event: Event) {
  event.preventDefault()
  emit('save', {
    firstName: firstName.value,
    lastName: lastName.value,
    businessName: businessName.value,
    professionalType: professionalType.value,
    postcode: postcode.value,
    methods: methods.value,
    instagram: instagram.value,
    website: website.value,
    declaration: declaration.value,
  })
}
</script>

<template>
  <form class="professional-application mt-8 grid gap-10" method="post" novalidate @submit.prevent="onSubmit">
    <section>
      <h2 class="ikona-h3 text-espresso">Your details</h2>
      <div class="mt-6 grid gap-6 lg:grid-cols-2">
        <IkonaField v-model="firstName" label="First name" autocomplete="given-name" :error="errors.firstName" />
        <IkonaField v-model="lastName" label="Last name" autocomplete="family-name" :error="errors.lastName" />
        <div class="lg:col-span-2">
          <p class="ikona-label text-espresso">Email</p>
          <p class="application-email ikona-body mt-2 text-espresso">
            <template v-for="(part, index) in emailParts" :key="`${part}-${index}`">{{ part }}<wbr v-if="part === '@' || part === '.'"></template>
          </p>
          <p class="ikona-caption mt-2 text-ink-soft">This is the email address on your account. It cannot be changed here.</p>
        </div>
      </div>
    </section>
    <section>
      <h2 class="ikona-h3 text-espresso">Your business</h2>
      <div class="mt-6 grid gap-6 lg:grid-cols-2">
        <IkonaField v-model="businessName" class="lg:col-span-2" label="Business or salon name" autocomplete="organization" :error="errors.businessName" />
        <IkonaField
          v-model="professionalType"
          label="Professional type"
          type="select"
          :options="[{ value: '', label: 'Select a professional type' }, ...PROFESSIONAL_TYPES]"
          :error="errors.professionalType"
        />
        <IkonaField v-model="postcode" label="Business postcode" autocomplete="postal-code" :error="errors.postcode" />
        <fieldset class="lg:col-span-2">
          <legend class="ikona-label text-espresso">Extension methods</legend>
          <div class="mt-3 grid gap-2">
            <IkonaChoice
              v-for="method in EXTENSION_METHODS"
              :key="method.value"
              :label="method.label"
              :model-value="methods.includes(method.value)"
              @update:model-value="toggleMethod(method.value, $event)"
            />
          </div>
          <p v-if="errors.methods" class="ikona-caption mt-2 text-error" role="alert">{{ errors.methods }}</p>
        </fieldset>
        <IkonaField v-model="instagram" label="Instagram profile" hint="Optional." :error="errors.instagram" />
        <IkonaField v-model="website" label="Business website" hint="Optional." :error="errors.website" />
      </div>
    </section>
    <div class="grid max-w-[40rem] gap-6">
      <IkonaChoice
        v-model="declaration"
        label="I am a hair extension professional and these details are accurate."
      />
      <p v-if="errors.declaration" class="ikona-caption -mt-4 text-error" role="alert">{{ errors.declaration }}</p>
      <p class="ikona-caption text-ink-soft">
        We use these details to review your application.
        <a v-if="developmentOpen" class="ikona-text-link" href="/privacy-policy">Privacy policy</a>
        <button v-else type="button" class="ikona-text-link" @click="privacy = true">Privacy policy</button>
      </p>
      <IkonaButton type="submit" :loading="submitting" :disabled="submitting">Submit application</IkonaButton>
    </div>
    <IkonaDialog :open="privacy" title="Privacy policy is not published yet" @close="privacy = false">
      <p>Privacy policy does not open a further page.</p>
    </IkonaDialog>
  </form>
</template>

<style scoped>
.application-email {
  overflow-wrap: normal;
  word-break: normal;
}

.professional-application :deep(.ikona-option) {
  display: flex;
  width: 100%;
  align-items: flex-start;
  padding-block: 0.75rem;
}

.professional-application :deep(.ikona-option span) {
  min-width: 0;
}
</style>
