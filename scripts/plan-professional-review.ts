import { adminGraphql } from '../shared/shopify/admin-token.ts'
import { normaliseStoreDomain } from '../shared/shopify/config.ts'
import { assertDevelopmentStore } from '../shared/shopify/professional-provision.ts'
import {
  PROFESSIONAL_REVIEW_ACCESS,
  PROFESSIONAL_REVIEW_FIELDS,
  PROFESSIONAL_REVIEW_TYPE,
} from '../shared/shopify/professional-review.ts'

const domain = normaliseStoreDomain(process.env.NUXT_SHOPIFY_STORE_DOMAIN)
assertDevelopmentStore(domain)
const result = await adminGraphql<{ metaobjectDefinitionByType: { type: string } | null }>({
  storeDomain: domain,
  clientId: process.env.NUXT_SHOPIFY_ADMIN_CLIENT_ID?.trim() ?? '',
  clientSecret: process.env.NUXT_SHOPIFY_ADMIN_CLIENT_SECRET?.trim() ?? '',
  query: `query { metaobjectDefinitionByType(type: "${PROFESSIONAL_REVIEW_TYPE}") { type } }`,
})

process.stdout.write(`${JSON.stringify({
  store: domain,
  changed: false,
  definition: result.data.metaobjectDefinitionByType ? 'present' : 'absent',
  proposal: {
    type: PROFESSIONAL_REVIEW_TYPE,
    name: 'IKONA professional review',
    access: PROFESSIONAL_REVIEW_ACCESS,
    fields: PROFESSIONAL_REVIEW_FIELDS,
    provisioning: 'Do not create this definition until the proposal is approved. Do not backfill existing customers.',
  },
}, null, 2)}\n`)
