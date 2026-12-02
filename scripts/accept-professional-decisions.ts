import { adminGraphql } from '../shared/shopify/admin-token.ts'
import { DEVELOPMENT_STORE_DOMAIN } from '../shared/shopify/catalogue-provision.ts'
import { storefrontEndpoint } from '../shared/shopify/endpoints.ts'
import { executeGraphQL } from '../shared/shopify/graphql.ts'
import {
  PROFESSIONAL_APPLICATION_KEY,
  PROFESSIONAL_APPLICATION_NAMESPACE,
  PROFESSIONAL_APPLICATION_TYPE,
  pendingApplicationRecord,
} from '../shared/shopify/professional-application.ts'
import { customerIsProtected } from '../shared/shopify/professional-decision.ts'
import { PROFESSIONAL_REVIEW_TYPE, reviewHandle, reviewIndexMutation } from '../shared/shopify/professional-review.ts'
import type { StoredProfessionalApplication } from '../shared/shopify/professional-application.ts'

const domain = process.env.NUXT_SHOPIFY_STORE_DOMAIN ?? ''
const clientId = process.env.NUXT_SHOPIFY_ADMIN_CLIENT_ID ?? ''
const clientSecret = process.env.NUXT_SHOPIFY_ADMIN_CLIENT_SECRET ?? ''
const storefrontToken = process.env.NUXT_SHOPIFY_STOREFRONT_PRIVATE_TOKEN ?? ''
const command = process.argv[2]
const address = { address1: '1 Acceptance Lane', city: 'London', postcode: 'SW1A 1AA', countryCode: 'GB' as const }

const customers = {
  approve: 'hello+phase4e3-approve@ikonahair.com',
  decline: 'hello+phase4e3-decline@ikonahair.com',
  concurrentA: 'hello+phase4e3-concurrent-a@ikonahair.com',
  concurrentB: 'hello+phase4e3-concurrent-b@ikonahair.com',
  index: 'hello+phase4e3-index@ikonahair.com',
  repair: 'hello+phase4e3-repair@ikonahair.com',
} as const

if (domain !== DEVELOPMENT_STORE_DOMAIN) {
  throw new Error('Refusing to run outside the IKONA development store.')
}
if (command !== 'setup' && command !== 'decide') {
  throw new Error('Use setup or decide.')
}

async function admin<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  const result = await adminGraphql<T>({ storeDomain: domain, clientId, clientSecret, query, variables })
  return result.data
}

function applicationValue(email: string, businessName: string, customerId: string): string {
  if (customerIsProtected({ id: customerId, email })) {
    throw new Error('Refusing to write an accepted customer.')
  }
  return JSON.stringify(pendingApplicationRecord({
    id: customerId,
    email,
    firstName: 'Phase',
    lastName: 'Acceptance',
  }, {
    firstName: 'Phase',
    lastName: 'Acceptance',
    businessName,
    professionalType: 'salon-owner',
    postcode: 'SW1A 1AA',
    methods: ['genius-wefts'],
    instagram: null,
    website: null,
  }, new Date()))
}

async function findCustomer(email: string): Promise<{ id: string, email: string } | null> {
  const result = await admin<{ customers: { nodes: Array<{ id: string, email: string | null }> } }>(`
    query FindCustomer($query: String!) {
      customers(first: 5, query: $query) { nodes { id email } }
    }
  `, { query: `email:${email}` })
  const matches = result.customers.nodes.filter(customer => customer.email?.toLowerCase() === email)
  if (matches.length > 1) {
    throw new Error(`More than one customer matches ${email}.`)
  }
  return matches[0] ? { id: matches[0].id, email } : null
}

async function ensureCustomer(email: string): Promise<{ id: string, email: string }> {
  const existing = await findCustomer(email)
  if (existing) {
    return existing
  }
  const created = await admin<{ customerCreate: { customer: { id: string, email: string } | null, userErrors: Array<{ message: string }> } }>(`
    mutation CreateAcceptanceCustomer($input: CustomerInput!) {
      customerCreate(input: $input) {
        customer { id email }
        userErrors { field message }
      }
    }
  `, { input: { email, firstName: 'Phase', lastName: 'Acceptance', tags: ['ikona-phase-4e3'] } })
  if (!created.customerCreate.customer || created.customerCreate.userErrors.length > 0) {
    throw new Error(created.customerCreate.userErrors.map(error => error.message).join(' ') || 'Customer was not created.')
  }
  return { id: created.customerCreate.customer.id, email }
}

async function readApplication(customerId: string): Promise<{ value: string | null, digest: string | null }> {
  const result = await admin<{ customer: { metafield: { value: string, compareDigest: string } | null } | null }>(`
    query ReadApplication($id: ID!) {
      customer(id: $id) {
        metafield(namespace: "${PROFESSIONAL_APPLICATION_NAMESPACE}", key: "${PROFESSIONAL_APPLICATION_KEY}") { value compareDigest }
      }
    }
  `, { id: customerId })
  return { value: result.customer?.metafield?.value ?? null, digest: result.customer?.metafield?.compareDigest ?? null }
}

async function writePending(customer: { id: string, email: string }, businessName: string, index: boolean): Promise<void> {
  const current = await readApplication(customer.id)
  if (current.value) {
    return
  }
  const written = await admin<{ metafieldsSet: { userErrors: Array<{ message: string }> } }>(`
    mutation WriteApplication($metafields: [MetafieldsSetInput!]!) {
      metafieldsSet(metafields: $metafields) { userErrors { field message code } }
    }
  `, {
    metafields: [{
      ownerId: customer.id,
      namespace: PROFESSIONAL_APPLICATION_NAMESPACE,
      key: PROFESSIONAL_APPLICATION_KEY,
      type: PROFESSIONAL_APPLICATION_TYPE,
      value: applicationValue(customer.email, businessName, customer.id),
      compareDigest: null,
    }],
  })
  if (written.metafieldsSet.userErrors.length > 0) {
    throw new Error(written.metafieldsSet.userErrors.map(error => error.message).join(' '))
  }
  if (!index) {
    return
  }
  const stored = JSON.parse(applicationValue(customer.email, businessName, customer.id)) as StoredProfessionalApplication
  const saved = await saveIndex(customer.id, stored)
  if (!saved) {
    throw new Error(`The review index was not saved for ${businessName}.`)
  }
}

async function saveIndex(customerId: string, application: StoredProfessionalApplication): Promise<boolean> {
  const customerNumber = customerId.replace('gid://shopify/Customer/', '')
  const handle = { type: PROFESSIONAL_REVIEW_TYPE, handle: reviewHandle(customerNumber) }
  const existing = await admin<{ metaobjectByHandle: { fields: Array<{ key: string, value: string | null }> } | null }>(`
    query ReviewIndex($handle: MetaobjectHandleInput!) { metaobjectByHandle(handle: $handle) { fields { key value } } }
  `, { handle })
  const status = existing.metaobjectByHandle?.fields.find(field => field.key === 'status')?.value ?? null
  const mutation = reviewIndexMutation({
    customerNumber,
    application,
    existingStatus: status === 'pending' || status === 'approved' || status === 'declined' || status === 'suspended' ? status : null,
  })
  if (existing.metaobjectByHandle && status === null) {
    return false
  }
  if (mutation.action === 'skip') {
    return true
  }
  const written = await admin<{ metaobjectUpsert: { metaobject: { id: string } | null, userErrors: Array<{ message: string }> } }>(`
    mutation UpsertReviewIndex($handle: MetaobjectHandleInput!, $metaobject: MetaobjectUpsertInput!) {
      metaobjectUpsert(handle: $handle, metaobject: $metaobject) { metaobject { id } userErrors { field message } }
    }
  `, { handle, metaobject: { fields: mutation.fields } })
  return written.metaobjectUpsert.userErrors.length === 0 && Boolean(written.metaobjectUpsert.metaobject)
}

async function snapshotProtected(): Promise<unknown> {
  return admin(`
    query ProtectedSnapshot {
      hello: customer(id: "gid://shopify/Customer/29602650685770") {
        email
        metafield(namespace: "${PROFESSIONAL_APPLICATION_NAMESPACE}", key: "${PROFESSIONAL_APPLICATION_KEY}") { value compareDigest }
      }
      professional: customer(id: "gid://shopify/Customer/29603370631498") {
        email
        companyContactProfiles { company { id name } roleAssignments(first: 5) { nodes { id role { name } } } }
      }
      markets(first: 10, query: "handle:ikona-professional-uk") {
        nodes { id handle conditions { companyLocationsCondition { companyLocations(first: 50) { pageInfo { hasNextPage } nodes { id } } } } }
      }
    }
  `)
}

async function prices(locationId: string | null): Promise<unknown> {
  const query = locationId
    ? `query Prices($locationId: ID!) { productVariants(first: 10, query: "sku:IK-GW-20-001 OR sku:IK-GW-22-001 OR sku:IK-GW-24-001") { nodes { sku price contextualPricing(context: { companyLocationId: $locationId }) { price { amount currencyCode } } } } }`
    : `query RetailPrices { productVariants(first: 10, query: "sku:IK-GW-20-001 OR sku:IK-GW-22-001 OR sku:IK-GW-24-001") { nodes { sku price } } }`
  return admin(query, locationId ? { locationId } : undefined)
}

async function setup(): Promise<void> {
  const before = await snapshotProtected()
  const created = {
    approve: await ensureCustomer(customers.approve),
    decline: await ensureCustomer(customers.decline),
    concurrentA: await ensureCustomer(customers.concurrentA),
    concurrentB: await ensureCustomer(customers.concurrentB),
    index: await ensureCustomer(customers.index),
    repair: await ensureCustomer(customers.repair),
  }
  await writePending(created.approve, 'Phase Approve Salon', true)
  await writePending(created.decline, 'Phase Decline Salon', true)
  await writePending(created.concurrentA, 'Phase Concurrent A', true)
  await writePending(created.concurrentB, 'Phase Concurrent B', true)
  await writePending(created.index, 'Phase Index Salon', true)
  await writePending(created.repair, 'Phase Repair Salon', false)
  const repairNumber = created.repair.id.replace('gid://shopify/Customer/', '')
  const repairIndex = await admin<{ metaobjectByHandle: { id: string } | null }>(`
    query RepairIndex($handle: MetaobjectHandleInput!) { metaobjectByHandle(handle: $handle) { id } }
  `, { handle: { type: PROFESSIONAL_REVIEW_TYPE, handle: reviewHandle(repairNumber) } })
  process.stdout.write(`${JSON.stringify({
    phase: 'setup',
    customers: Object.fromEntries(Object.entries(created).map(([key, value]) => [key, value.id])),
    repairIndexBefore: Boolean(repairIndex.metaobjectByHandle),
    retailPrices: await prices(null),
    protectedBefore: before,
  }, null, 2)}\n`)
}

async function decide(): Promise<void> {
  const session = process.env.IKONA_STAFF_SESSION ?? ''
  if (session.length === 0) {
    throw new Error('A staff session is required for decisions.')
  }
  const approve = await findCustomer(customers.approve)
  const decline = await findCustomer(customers.decline)
  const concurrentA = await findCustomer(customers.concurrentA)
  const concurrentB = await findCustomer(customers.concurrentB)
  const repair = await findCustomer(customers.repair)
  if (!approve || !decline || !concurrentA || !concurrentB || !repair) {
    throw new Error('Run setup before decisions.')
  }
  const repairApplication = JSON.parse((await readApplication(repair.id)).value ?? 'null') as StoredProfessionalApplication | null
  const repairSaved = repairApplication ? await saveIndex(repair.id, repairApplication) : false
  const customerAttempt = await postDecision(decline.id, 'decline', null, { authorization: undefined, cookie: 'ikona_session=customer-session' })
  const declined = await postDecision(decline.id, 'decline', 'We could not confirm the business details.', { session, notes: 'Acceptance note. Not for the customer.' })
  const reopened = await postDecision(decline.id, 'reopen', null, { session })
  const [firstConcurrent, secondConcurrent] = await Promise.all([
    postDecision(concurrentA.id, 'approve', null, { session, notes: 'Concurrent A' }),
    postDecision(concurrentB.id, 'approve', null, { session, notes: 'Concurrent B' }),
  ])
  const approved = await postDecision(approve.id, 'approve', null, { session, notes: 'Primary approval' })
  const duplicate = await postDecision(approve.id, 'approve', null, { session })
  const location = await customerLocation(approve.id)
  const professionalPrices = location ? await prices(location) : null
  const checkout = location ? await checkoutProbe(location) : null
  const suspended = await postDecision(approve.id, 'suspend', null, { session, notes: 'Suspension acceptance' })
  const cartId = checkout && typeof checkout === 'object' && 'cartId' in checkout && typeof checkout.cartId === 'string' ? checkout.cartId : null
  const afterSuspension = location ? await checkoutProbe(location, cartId) : null
  const reinstated = await postDecision(approve.id, 'reinstate', null, { session })
  const restoredPrices = location ? await prices(location) : null
  process.stdout.write(`${JSON.stringify({
    phase: 'decide',
    repairSaved,
    customerAttempt,
    declined,
    reopened,
    concurrent: [firstConcurrent, secondConcurrent],
    approved,
    duplicate,
    professionalPrices,
    checkout,
    suspended,
    afterSuspension,
    reinstated,
    restoredPrices,
    protectedAfter: await snapshotProtected(),
    market: await admin(`query MarketAfter { markets(first: 10, query: "handle:ikona-professional-uk") { nodes { id conditions { companyLocationsCondition { companyLocations(first: 50) { pageInfo { hasNextPage } nodes { id name } } } } } } }`),
  }, null, 2)}\n`)
}

async function postDecision(customerId: string, action: string, customerReason: string | null, input: { session?: string, notes?: string, cookie?: string, authorization?: undefined }): Promise<unknown> {
  const number = customerId.replace('gid://shopify/Customer/', '')
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (input.session) {
    headers.authorization = `Bearer ${input.session}`
  }
  if (input.cookie) {
    headers.cookie = input.cookie
  }
  const response = await fetch(`https://localhost:3000/api/admin/professionals/${number}/decision`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      action,
      address: action === 'approve' ? address : null,
      customerReason,
      internalNotes: input.notes ?? '',
    }),
  })
  const body = await response.json().catch(() => ({ status: 'error', message: 'The decision response was not JSON.' }))
  return { http: response.status, body }
}

async function customerLocation(customerId: string): Promise<string | null> {
  const result = await admin<{ customer: { companyContactProfiles: Array<{ roleAssignments: { nodes: Array<{ companyLocation: { id: string } | null }> } }> } | null }>(`
    query CustomerLocation($id: ID!) {
      customer(id: $id) { companyContactProfiles { roleAssignments(first: 5) { nodes { companyLocation { id } } } } }
    }
  `, { id: customerId })
  return result.customer?.companyContactProfiles[0]?.roleAssignments.nodes[0]?.companyLocation?.id ?? null
}

async function checkoutProbe(locationId: string, existingCartId: string | null = null): Promise<unknown> {
  if (!storefrontToken) {
    return { skipped: 'no-storefront-token' }
  }
  const variant = await admin<{ productVariants: { nodes: Array<{ id: string, sku: string | null }> } }>(`
    query Variant { productVariants(first: 1, query: "sku:IK-GW-20-001") { nodes { id sku } } }
  `)
  const merchandiseId = variant.productVariants.nodes[0]?.id
  if (!merchandiseId) {
    return { skipped: 'variant-not-found' }
  }
  if (existingCartId) {
    const current = await executeGraphQL<{ cart: { checkoutUrl: string, cost: { subtotalAmount: { amount: string, currencyCode: string } } } | null }>({
      url: storefrontEndpoint(domain),
      query: `query Cart($id: ID!) { cart(id: $id) { checkoutUrl cost { subtotalAmount { amount currencyCode } } } }`,
      variables: { id: existingCartId },
      headers: { 'Shopify-Storefront-Private-Token': storefrontToken },
      secrets: [storefrontToken],
    })
    return { cartId: existingCartId, cart: current.data.cart }
  }
  const created = await executeGraphQL<{ cartCreate: { cart: { id: string, checkoutUrl: string, cost: { subtotalAmount: { amount: string, currencyCode: string } } } | null, userErrors: Array<{ message: string }> } }>({
    url: storefrontEndpoint(domain),
    query: `mutation Cart($input: CartInput!) { cartCreate(input: $input) { cart { id checkoutUrl cost { subtotalAmount { amount currencyCode } } } userErrors { message } } }`,
    variables: {
      input: {
        lines: [{ merchandiseId, quantity: 1 }],
        buyerIdentity: { countryCode: 'GB', companyLocationId: locationId },
      },
    },
    headers: { 'Shopify-Storefront-Private-Token': storefrontToken },
    secrets: [storefrontToken],
  })
  return { cartId: created.data.cartCreate.cart?.id ?? null, create: { errors: created.data.cartCreate.userErrors, cost: created.data.cartCreate.cart?.cost ?? null, hasCheckoutUrl: Boolean(created.data.cartCreate.cart?.checkoutUrl) } }
}

const run = command === 'setup' ? setup() : decide()
run.catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : 'Acceptance failed.'}\n`)
  process.exitCode = 1
})
