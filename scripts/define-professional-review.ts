import { adminGraphql } from '../shared/shopify/admin-token.ts'
import { storefrontRequest } from '../shared/shopify/clients.ts'
import { normaliseStoreDomain } from '../shared/shopify/config.ts'
import { ShopifyRequestError } from '../shared/shopify/errors.ts'
import { assertDevelopmentStore } from '../shared/shopify/professional-provision.ts'
import { parseStoredProfessionalApplication } from '../shared/shopify/professional-application.ts'
import {
  PROFESSIONAL_REVIEW_ACCESS,
  PROFESSIONAL_REVIEW_FIELDS,
  PROFESSIONAL_REVIEW_TYPE,
  reviewHandle,
  reviewQueueQuery,
} from '../shared/shopify/professional-review.ts'

const PENDING_CUSTOMER = 'gid://shopify/Customer/29602650685770'
const PROFESSIONAL_CUSTOMER = 'gid://shopify/Customer/29603370631498'
const secrets: string[] = []

function fail(message: string): never {
  process.stderr.write(`${message}\n`)
  process.exit(2)
}

if (!process.argv.includes('--confirm')) {
  fail('Creating the review definition requires --confirm. No Shopify changes were made.')
}

const domain = normaliseStoreDomain(process.env.NUXT_SHOPIFY_STORE_DOMAIN)
try {
  assertDevelopmentStore(domain)
}
catch (error) {
  fail(error instanceof Error ? error.message : 'Refusing to call Shopify outside the development store.')
}

const clientId = process.env.NUXT_SHOPIFY_ADMIN_CLIENT_ID?.trim() ?? ''
const clientSecret = process.env.NUXT_SHOPIFY_ADMIN_CLIENT_SECRET?.trim() ?? ''
const storefrontToken = process.env.NUXT_SHOPIFY_STOREFRONT_PRIVATE_TOKEN?.trim() ?? ''
secrets.push(clientId, clientSecret, storefrontToken)
if (!clientId || !clientSecret || !storefrontToken) {
  fail('Shopify credentials are not available. No Shopify changes were made.')
}

const admin = { storeDomain: domain!, clientId, clientSecret }

async function graphql<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  const result = await adminGraphql<T>({ ...admin, query, variables })
  return result.data
}

const snapshotQuery = `
  query ReviewSnapshot($pending: ID!, $professional: ID!) {
    currentAppInstallation { accessScopes { handle } }
    companies(first: 5) { nodes { id name externalId locations(first: 5) { nodes { id name externalId } } } }
    markets(first: 10) { nodes { handle conditions { companyLocationsCondition { companyLocations(first: 20) { nodes { id } } } } } }
    pending: customer(id: $pending) { id metafield(namespace: "$app:ikona", key: "professional_application") { value } }
    professional: customer(id: $professional) { id metafield(namespace: "$app:ikona", key: "professional_application") { value } companyContactProfiles { company { id } roleAssignments(first: 5) { nodes { id } } } }
  }
`

interface Snapshot {
  currentAppInstallation: { accessScopes: Array<{ handle: string }> }
  companies: { nodes: Array<{ id: string, name: string, externalId: string | null, locations: { nodes: Array<{ id: string, name: string, externalId: string | null }> } }> }
  markets: { nodes: Array<{ handle: string, conditions: { companyLocationsCondition: { companyLocations: { nodes: Array<{ id: string }> } } | null } | null }> }
  pending: { metafield: { value: string } | null }
  professional: { metafield: { value: string } | null, companyContactProfiles: Array<{ company: { id: string } | null, roleAssignments: { nodes: Array<{ id: string }> } }> }
}

const before = await graphql<Snapshot>(snapshotQuery, { pending: PENDING_CUSTOMER, professional: PROFESSIONAL_CUSTOMER })
const application = before.pending.metafield?.value ? parseStoredProfessionalApplication(before.pending.metafield.value) : null
if (!application || application.status !== 'pending' || application.email !== 'hello@ikonahair.com') {
  fail('The pending customer application was not the expected unchanged record. No review record was written.')
}
if (before.professional.metafield?.value) {
  fail('The professional customer has an application. No review record was written.')
}

const definition = await graphql<{ metaobjectDefinitionByType: { id: string, access: { admin: string, storefront: string, customerAccount: string } } | null }>(
  `query { metaobjectDefinitionByType(type: "${PROFESSIONAL_REVIEW_TYPE}") { id access { admin storefront customerAccount } } }`,
)

if (!definition.metaobjectDefinitionByType) {
  const created = await graphql<{ metaobjectDefinitionCreate: { metaobjectDefinition: { id: string } | null, userErrors: Array<{ message: string }> } }>(
    `mutation CreateReviewDefinition($definition: MetaobjectDefinitionCreateInput!) {
      metaobjectDefinitionCreate(definition: $definition) {
        metaobjectDefinition { id }
        userErrors { field message }
      }
    }`,
    {
      definition: {
        type: PROFESSIONAL_REVIEW_TYPE,
        name: 'IKONA professional review',
        description: 'Private professional-application review and queue index.',
        displayNameKey: 'applicant_name',
        access: {
          admin: PROFESSIONAL_REVIEW_ACCESS.admin,
          storefront: PROFESSIONAL_REVIEW_ACCESS.storefront,
          customerAccount: PROFESSIONAL_REVIEW_ACCESS.customerAccount,
        },
        fieldDefinitions: PROFESSIONAL_REVIEW_FIELDS.map(field => ({
          key: field.key,
          name: field.name,
          type: field.type,
          required: field.required,
          ...(field.filterable ? { capabilities: { adminFilterable: { enabled: true } } } : {}),
        })),
      },
    },
  )
  const errors = created.metaobjectDefinitionCreate.userErrors.map(error => error.message)
  if (errors.length > 0 || !created.metaobjectDefinitionCreate.metaobjectDefinition) {
    fail(`The review definition was not created. ${errors.join(' ')}`)
  }
}

const customerNumber = '29602650685770'
const existingIndex = await graphql<{ metaobjectByHandle: { id: string } | null }>(
  `query($handle: MetaobjectHandleInput!) { metaobjectByHandle(handle: $handle) { id } }`,
  { handle: { type: PROFESSIONAL_REVIEW_TYPE, handle: reviewHandle(customerNumber) } },
)
const fields = [
  ['schema_version', '1'],
  ['customer_id', customerNumber],
  ['status', application.status],
  ['applicant_name', `${application.firstName} ${application.lastName}`],
  ['business_name', application.businessName],
  ['email', application.email],
  ['submitted_at', application.submittedAt],
  ['professional_type', application.professionalType],
  ['postcode', application.postcode],
  ['methods', JSON.stringify(application.methods)],
  ['declaration_accepted_at', application.declarationAcceptedAt],
  ['operation_claim', JSON.stringify({ state: 'idle', action: null, operationId: null })],
  ['audit', JSON.stringify([{ at: new Date().toISOString(), action: 'index-created', status: application.status }])],
] as const

if (!existingIndex.metaobjectByHandle) {
  const upsert = await graphql<{ metaobjectUpsert: { metaobject: { id: string, handle: string } | null, userErrors: Array<{ message: string }> } }>(
    `mutation IndexPendingReview($handle: MetaobjectHandleInput!, $metaobject: MetaobjectUpsertInput!) {
      metaobjectUpsert(handle: $handle, metaobject: $metaobject) {
        metaobject { id handle }
        userErrors { field message }
      }
    }`,
    {
      handle: { type: PROFESSIONAL_REVIEW_TYPE, handle: reviewHandle(customerNumber) },
      metaobject: { fields: fields.map(([key, value]) => ({ key, value })) },
    },
  )
  if (upsert.metaobjectUpsert.userErrors.length > 0 || !upsert.metaobjectUpsert.metaobject) {
    fail(`The review index was not saved. ${upsert.metaobjectUpsert.userErrors.map(error => error.message).join(' ')}`)
  }
}

const after = await graphql<Snapshot>(snapshotQuery, { pending: PENDING_CUSTOMER, professional: PROFESSIONAL_CUSTOMER })
if (after.pending.metafield?.value !== before.pending.metafield?.value) {
  fail('The customer application metafield changed. That was not authorised.')
}
if (JSON.stringify(after.companies) !== JSON.stringify(before.companies) || JSON.stringify(after.markets) !== JSON.stringify(before.markets)) {
  fail('A company, location, or market changed. That was not authorised.')
}
if (JSON.stringify(after.professional) !== JSON.stringify(before.professional)) {
  fail('The professional customer changed. That was not authorised.')
}

const access = await graphql<{ metaobjectDefinitionByType: { access: { admin: string, storefront: string, customerAccount: string }, fieldDefinitions: Array<{ key: string, capabilities: { adminFilterable: { enabled: boolean } } }> } }>(
  `query { metaobjectDefinitionByType(type: "${PROFESSIONAL_REVIEW_TYPE}") { access { admin storefront customerAccount } fieldDefinitions { key capabilities { adminFilterable { enabled } } } } }`,
)
const queue = await graphql<{ metaobjects: { nodes: Array<{ handle: string, fields: Array<{ key: string, value: string }> }> } }>(
  `query QueueCheck($query: String!) {
    metaobjects(type: "${PROFESSIONAL_REVIEW_TYPE}", first: 25, query: $query, sortKey: "updated_at", reverse: false) {
      nodes { handle fields { key value } }
    }
  }`,
  { query: reviewQueueQuery('pending', 'IKONA Acceptance') },
)
let storefrontBlocked: boolean
try {
  const storefront = await storefrontRequest<{ metaobject: { id: string } | null }>({
    storeDomain: domain!,
    token: storefrontToken,
    query: `query { metaobject(handle: { type: "${PROFESSIONAL_REVIEW_TYPE}", handle: "${reviewHandle(customerNumber)}" }) { id } }`,
    extraSecrets: secrets,
  })
  storefrontBlocked = storefront.data.metaobject === null
}
catch (error) {
  storefrontBlocked = error instanceof ShopifyRequestError
}

const professionalIndex = await graphql<{ metaobjectByHandle: { id: string } | null }>(
  `query($handle: MetaobjectHandleInput!) { metaobjectByHandle(handle: $handle) { id } }`,
  { handle: { type: PROFESSIONAL_REVIEW_TYPE, handle: reviewHandle('29603370631498') } },
)

process.stdout.write(`${JSON.stringify({
  changedDefinition: !definition.metaobjectDefinitionByType,
  scopes: before.currentAppInstallation.accessScopes.map(scope => scope.handle).sort(),
  access: access.metaobjectDefinitionByType.access,
  filterable: access.metaobjectDefinitionByType.fieldDefinitions.filter(field => field.capabilities.adminFilterable.enabled).map(field => field.key),
  queueHandles: queue.metaobjects.nodes.map(node => node.handle),
  submittedAt: application.submittedAt,
  metafieldUnchanged: true,
  commerceUnchanged: true,
  professionalIndex: professionalIndex.metaobjectByHandle ? 'present' : 'absent',
  storefrontBlocked,
}, null, 2)}\n`)
