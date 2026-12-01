<script setup lang="ts">
export interface AddressDraft {
  firstName: string
  lastName: string
  address1: string
  address2: string
  city: string
  zoneCode: string
  zip: string
  countryCode: string
  phone: string
  defaultAddress: boolean
}

const draft = defineModel<AddressDraft>({ required: true })

defineProps<{
  errors: Record<string, string>
  busy: boolean
  submitLabel: string
}>()

const emit = defineEmits<{
  save: []
  cancel: []
}>()

function update(key: keyof AddressDraft, value: string | boolean) {
  draft.value = { ...draft.value, [key]: value }
}

const countries = computed(() => {
  const options = [{ value: 'GB', label: 'United Kingdom' }]
  if (draft.value.countryCode && draft.value.countryCode !== 'GB') {
    options.push({ value: draft.value.countryCode, label: draft.value.countryCode })
  }
  return options
})
</script>

<template>
  <form class="ikona-account-fields" @submit.prevent="emit('save')">
    <IkonaField :model-value="draft.firstName" label="First name" autocomplete="given-name" :error="errors.firstName" @update:model-value="update('firstName', $event)" />
    <IkonaField :model-value="draft.lastName" label="Last name" autocomplete="family-name" :error="errors.lastName" @update:model-value="update('lastName', $event)" />
    <IkonaField :model-value="draft.address1" class="is-wide" label="Address line 1" autocomplete="address-line1" :error="errors.address1" @update:model-value="update('address1', $event)" />
    <IkonaField :model-value="draft.address2" class="is-wide" label="Address line 2" autocomplete="address-line2" hint="Optional" :error="errors.address2" @update:model-value="update('address2', $event)" />
    <IkonaField :model-value="draft.city" label="Town or city" autocomplete="address-level2" :error="errors.city" @update:model-value="update('city', $event)" />
    <IkonaField :model-value="draft.zoneCode" label="County" autocomplete="address-level1" hint="Optional" :error="errors.zoneCode" @update:model-value="update('zoneCode', $event)" />
    <IkonaField :model-value="draft.zip" label="Postcode" autocomplete="postal-code" :error="errors.zip" @update:model-value="update('zip', $event)" />
    <IkonaField :model-value="draft.countryCode" type="select" label="Country" autocomplete="country" :options="countries" :error="errors.countryCode" @update:model-value="update('countryCode', $event)" />
    <IkonaField :model-value="draft.phone" class="is-wide" label="Telephone" type="tel" autocomplete="tel" hint="Optional. Include the country code, for example +44." :error="errors.phone" @update:model-value="update('phone', $event)" />
    <IkonaChoice :model-value="draft.defaultAddress" class="is-wide" label="Use as the default delivery address" @update:model-value="update('defaultAddress', $event)" />
    <p v-if="errors.defaultAddress" class="ikona-caption text-error is-wide">{{ errors.defaultAddress }}</p>
    <div class="ikona-account-actions is-wide">
      <IkonaButton type="submit" :loading="busy" :disabled="busy">{{ submitLabel }}</IkonaButton>
      <IkonaButton variant="text" type="button" :disabled="busy" @click="emit('cancel')">Cancel</IkonaButton>
    </div>
  </form>
</template>
