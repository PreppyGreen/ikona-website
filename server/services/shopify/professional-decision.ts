import { randomUUID } from 'node:crypto'
import { PROFESSIONAL_APPLICATION_KEY, PROFESSIONAL_APPLICATION_NAMESPACE, PROFESSIONAL_APPLICATION_TYPE } from '../../../shared/shopify/professional-application'
import {
  advanceOperation,
  appendAudit,
  claimWasLost,
  companyLookupId,
  completeDecision,
  customerIsProtected,
  decisionAuditEntry,
  decisionMetafieldValue,
  externalIdSearch,
  heldMarketLock,
  interruptOperation,
  locationLookupId,
  marketLockMove,
  marketLockValue,
  cataloguePricesConfirmed,
  locationRetention,
  marketMembershipPlan,
  marketRemovalPlan,
  marketStillContains,
  nextDecisionStage,
  parseAudit,
  parseDecisionApplication,
  parseMarketLock,
  prepareDecision,
  PROFESSIONAL_MARKET_LOCK_KEY,
  GENIUS_WEFT_PROFESSIONAL_AMOUNTS,
  GENIUS_WEFT_RETAIL_AMOUNTS,
  readCustomerReason,
  readInternalNotes,
  readVerifiedAddress,
  singleExternalMatch,
  type DecisionApplication,
  type DecisionAuditEntry,
  type DecisionProvision,
  type DecisionStage,
  type MarketMembership,
} from '../../../shared/shopify/professional-decision'
import { PROFESSIONAL_MARKET_HANDLE } from '../../../shared/shopify/professional-desk'
import { ensureReviewIndex } from './professional-review-index'
import { PROFESSIONAL_REVIEW_TYPE, reviewHandle, type ReviewAction } from '../../../shared/shopify/professional-review'

type Graphql = <T>(query: string, variables?: Record<string, unknown>) => Promise<T>

export interface DecisionOutcome {
  status: number
  body: {
    status: 'saved' | 'error'
    message: string
    applicationStatus?: DecisionApplication['status']
    operationId?: string
    stage?: DecisionStage | 'interrupted'
    index?: 'saved' | 'incomplete'
    price?: { amount: string, currency: string } | null
  }
}

const READ_APPLICATION = `
  query DecisionApplication($id: ID!) {
    customer(id: $id) {
      id
      email
      metafield(namespace: "${PROFESSIONAL_APPLICATION_NAMESPACE}", key: "${PROFESSIONAL_APPLICATION_KEY}") {
        value
        compareDigest
      }
    }
  }
`

const SET_APPLICATION = `
  mutation DecisionApplicationSet($metafields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $metafields) {
      metafields { compareDigest }
      userErrors { field message code }
    }
  }
`

const LOOKUP_COMPANY = `
  query DecisionCompanyLookup($query: String!) {
    companies(first: 5, query: $query) {
      pageInfo { hasNextPage }
        nodes {
          id
          externalId
          locations(first: 5) {
            pageInfo { hasNextPage }
            nodes { id externalId }
          }
        }
    }
  }
`

const CREATE_COMPANY = `
  mutation DecisionCompanyCreate($input: CompanyCreateInput!) {
    companyCreate(input: $input) {
      company {
        id
        locations(first: 5) { pageInfo { hasNextPage } nodes { id externalId } }
      }
      userErrors { field message }
    }
  }
`

const CREATE_LOCATION = `
  mutation DecisionLocationCreate($companyId: ID!, $input: CompanyLocationInput!) {
    companyLocationCreate(companyId: $companyId, input: $input) {
      companyLocation { id externalId }
      userErrors { field message }
    }
  }
`

const LOOKUP_LOCATION = `
  query DecisionLocationLookup($query: String!) {
    companyLocations(first: 5, query: $query) {
      pageInfo { hasNextPage }
      nodes { id externalId company { id } }
    }
  }
`

const READ_COMPANY_ACCESS = `
  query DecisionCompanyAccess($id: ID!) {
    company(id: $id) {
      id
      contactRoles(first: 10) { pageInfo { hasNextPage } nodes { id name } }
      contacts(first: 10) {
        pageInfo { hasNextPage }
        nodes { id customer { id } }
      }
    }
  }
`

const ASSIGN_CONTACT = `
  mutation DecisionAssignContact($companyId: ID!, $customerId: ID!) {
    companyAssignCustomerAsContact(companyId: $companyId, customerId: $customerId) {
      companyContact { id }
      userErrors { field message }
    }
  }
`

const READ_ROLES = `
  query DecisionContactRoles($id: ID!) {
    companyContact(id: $id) {
      id
      roleAssignments(first: 10) {
        pageInfo { hasNextPage }
        nodes { id role { name } companyLocation { id } }
      }
    }
  }
`

const ASSIGN_ROLE = `
  mutation DecisionAssignRole($companyContactId: ID!, $companyContactRoleId: ID!, $companyLocationId: ID!) {
    companyContactAssignRole(companyContactId: $companyContactId, companyContactRoleId: $companyContactRoleId, companyLocationId: $companyLocationId) {
      companyContactRoleAssignment { id }
      userErrors { field message }
    }
  }
`

const REVOKE_ROLE = `
  mutation DecisionRevokeRole($companyContactId: ID!, $companyContactRoleAssignmentId: ID!) {
    companyContactRevokeRole(companyContactId: $companyContactId, companyContactRoleAssignmentId: $companyContactRoleAssignmentId) {
      revokedCompanyContactRoleAssignmentId
      userErrors { field message }
    }
  }
`

const READ_MARKET = `
  query DecisionMarket {
    markets(first: 10, query: "handle:${PROFESSIONAL_MARKET_HANDLE}") {
      pageInfo { hasNextPage }
      nodes {
        id
        handle
        conditions {
          companyLocationsCondition {
            companyLocations(first: 50) {
              pageInfo { hasNextPage }
              nodes { id }
            }
          }
        }
      }
    }
  }
`

const ADD_MARKET_LOCATIONS = `
  mutation DecisionMarketAdd($id: ID!, $locationIds: [ID!]!) {
    marketUpdate(id: $id, input: { conditions: { conditionsToAdd: { companyLocationsCondition: { companyLocationIds: $locationIds } } } }) {
      market { id }
      userErrors { field message }
    }
  }
`

const REMOVE_MARKET_LOCATIONS = `
  mutation DecisionMarketRemove($id: ID!, $locationIds: [ID!]!) {
    marketUpdate(id: $id, input: { conditions: { conditionsToDelete: { companyLocationsCondition: { companyLocationIds: $locationIds } } } }) {
      market { id }
      userErrors { field message }
    }
  }
`

const READ_LOCATION = `
  query DecisionLocation($id: ID!) {
    companyLocation(id: $id) { id externalId company { id } }
  }
`

const READ_PRICE = `
  query DecisionPrice($query: String!, $locationId: ID!) {
    productVariants(first: 10, query: $query) {
      nodes {
        sku
        price
        contextualPricing(context: { companyLocationId: $locationId }) {
          price { amount currencyCode }
        }
      }
    }
  }
`

const READ_LOCK = `
  query DecisionMarketLock {
    shop {
      id
      metafield(namespace: "${PROFESSIONAL_APPLICATION_NAMESPACE}", key: "${PROFESSIONAL_MARKET_LOCK_KEY}") {
        value
        compareDigest
      }
    }
  }
`

const READ_REVIEW = `
  query DecisionReview($handle: MetaobjectHandleInput!) {
    metaobjectByHandle(handle: $handle) { fields { key value } }
  }
`

const UPDATE_REVIEW = `
  mutation DecisionReviewUpdate($handle: MetaobjectHandleInput!, $metaobject: MetaobjectUpsertInput!) {
    metaobjectUpsert(handle: $handle, metaobject: $metaobject) {
      metaobject { id }
      userErrors { field message }
    }
  }
`

export async function executeProfessionalDecision(input: {
  request: Graphql
  customerId: string
  action: ReviewAction
  reviewerId: string
  reviewerName: string
  address: unknown
  customerReason: unknown
  internalNotes: unknown
  now?: Date
}): Promise<DecisionOutcome> {
  const now = input.now ?? new Date()
  const stamp = now.toISOString()
  const read = await readApplication(input.request, input.customerId)
  if (!read.ok) {
    return failure(read.status, read.message)
  }
  if (customerIsProtected({ id: read.customerId, email: read.email })) {
    return failure(403, 'This customer is part of an accepted development check and cannot be changed.')
  }
  const address = readVerifiedAddress(input.address)
  const reason = readCustomerReason(input.customerReason)
  const notes = readInternalNotes(input.internalNotes)
  if (address === 'invalid') {
    return failure(422, 'Enter a street, city, UK postcode, and country GB.')
  }
  if (reason === 'invalid') {
    return failure(422, 'Enter a customer-facing reason without markup.')
  }
  if (notes === null) {
    return failure(422, 'Enter internal notes without markup.')
  }
  const prepared = prepareDecision(read.application, {
    action: input.action,
    now: stamp,
    reviewerId: input.reviewerId,
    operationId: randomUUID(),
    address,
    customerReason: reason,
  })
  if (prepared.kind === 'invalid') {
    return failure(422, prepared.message)
  }
  if (prepared.kind === 'conflict' || prepared.kind === 'refuse') {
    return failure(prepared.kind === 'conflict' ? 409 : 409, prepared.message)
  }
  const claimed = await writeApplication(input.request, input.customerId, prepared.application, read.digest)
  if (!claimed.ok) {
    return claimed.lost
      ? failure(409, 'Another decision changed this application. Review it again before continuing.')
      : failure(503, claimed.message)
  }
  let current = claimed.application
  let digest = claimed.digest
  const previousStatus = read.application.status
  try {
    if (notes.length > 0) {
      await writeReviewFields(input.request, customerNumber(input.customerId), [
        { key: 'internal_notes', value: notes },
      ])
    }
    let price: { amount: string, currency: string } | null = null
    let stage = nextDecisionStage(input.action, current.operation?.stage ?? 'claimed')
    while (stage && current.operation) {
      const worked = await runStage({
        request: input.request,
        customerId: input.customerId,
        application: current,
        stage,
        now: new Date().toISOString(),
      })
      if (!worked.ok) {
        const interrupted = await markInterrupted(input.request, input.customerId, current, digest, worked.message)
        return interrupted
      }
      const advanced = stage === 'recorded'
        ? completeDecision(current, new Date().toISOString(), resultingStatus(input.action), input.action === 'decline' ? reason : null)
        : advanceOperation(current, new Date().toISOString(), stage, worked.resources)
      if (!advanced) {
        return failure(503, 'The decision could not be recorded.')
      }
      if (worked.price) {
        price = worked.price
      }
      const saved = await writeApplication(input.request, input.customerId, advanced, digest)
      if (!saved.ok) {
        return saved.lost
          ? failure(409, 'Another decision changed this application. Review it again before continuing.')
          : failure(503, saved.message)
      }
      current = saved.application
      digest = saved.digest
      stage = current.operation ? nextDecisionStage(input.action, current.operation.stage) : null
    }
    const operationId = prepared.application.operation?.operationId ?? ''
    const audit = decisionAuditEntry({
      at: new Date().toISOString(),
      action: prepared.kind === 'resume' ? 'resume' : input.action,
      reviewerId: input.reviewerId,
      previousStatus,
      newStatus: current.status,
      operationId,
      stage: 'recorded',
      outcome: 'completed',
      priceAmount: price?.amount ?? null,
      priceCurrency: price?.currency ?? null,
    })
    const index = await ensureReviewIndex({
      customerNumber: customerNumber(input.customerId),
      application: current,
      request: input.request,
    })
    let auditSaved = true
    try {
      await writeAudit(input.request, customerNumber(input.customerId), audit, current, input.reviewerName)
    }
    catch {
      auditSaved = false
    }
    return {
      status: 200,
      body: {
        status: 'saved',
        message: !auditSaved
          ? 'The decision is stored on the customer. The audit record was not written and can be repaired by resuming the review.'
          : index === 'saved'
            ? 'The decision has been recorded.'
            : 'The decision is stored on the customer. The review queue did not update and can be repaired by opening this application.',
        applicationStatus: current.status,
        operationId,
        index,
        price,
      },
    }
  }
  catch (error) {
    console.error(error)
    const message = error instanceof Error ? error.message : 'The decision stopped before it was finished.'
    return markInterrupted(input.request, input.customerId, current, digest, message)
  }
}

async function runStage(input: {
  request: Graphql
  customerId: string
  application: DecisionApplication
  stage: DecisionStage
  now: string
}): Promise<{ ok: true, resources: Partial<DecisionProvision>, price?: { amount: string, currency: string } } | { ok: false, message: string }> {
  const number = customerNumber(input.customerId)
  if (input.stage === 'company') {
    return ensureCompany(input.request, number, input.application)
  }
  if (input.stage === 'location') {
    return ensureLocation(input.request, number, input.application)
  }
  if (input.stage === 'contact') {
    return ensureContact(input.request, input.customerId, input.application)
  }
  if (input.stage === 'role') {
    return input.application.operation?.action === 'suspend'
      ? revokeOrdering(input.request, input.application)
      : ensureOrdering(input.request, input.application)
  }
  if (input.stage === 'market') {
    return input.application.operation?.action === 'suspend'
      ? removeDedicatedMarket(input.request, number, input.customerId, input.application, Date.parse(input.now))
      : ensureMarket(input.request, number, input.application, Date.parse(input.now))
  }
  if (input.stage === 'price') {
    return input.application.operation?.action === 'suspend'
      ? confirmSuspendedAccess(input.request, number, input.customerId, input.application)
      : ensurePrice(input.request, input.application)
  }
  return { ok: true, resources: {} }
}

async function ensureCompany(request: Graphql, customerNumberValue: string, application: DecisionApplication) {
  const externalId = companyLookupId(customerNumberValue)
  const found = await findCompany(request, externalId)
  if (found === 'stop') {
    return { ok: false as const, message: 'More than one company matches this customer. No further company was created.' }
  }
  if (found) {
    return { ok: true as const, resources: { companyId: found.id, locationId: found.locationId } }
  }
  const address = application.verifiedAddress
  if (!address) {
    return { ok: false as const, message: 'The verified address is missing, so the company was not created.' }
  }
  const created = await request<{ companyCreate: { company: { id: string, locations: { pageInfo: { hasNextPage: boolean }, nodes: Array<{ id: string, externalId: string | null }> } } | null, userErrors: Array<{ message: string }> } }>(CREATE_COMPANY, {
    input: {
      company: { name: application.businessName, externalId },
      companyLocation: locationInput(application.businessName, locationLookupId(customerNumberValue), address),
    },
  })
  const errors = created.companyCreate.userErrors.map(error => error.message).join(' ')
  if (errors.length > 0 || !created.companyCreate.company) {
    const again = await findCompany(request, externalId)
    if (again && again !== 'stop') {
      return { ok: true as const, resources: { companyId: again.id, locationId: again.locationId } }
    }
    return { ok: false as const, message: errors || 'Shopify did not return the company.' }
  }
  const location = created.companyCreate.company.locations.nodes.find(item => item.externalId === locationLookupId(customerNumberValue)) ?? null
  return {
    ok: true as const,
    resources: { companyId: created.companyCreate.company.id, locationId: location?.id ?? null },
  }
}

async function ensureLocation(request: Graphql, customerNumberValue: string, application: DecisionApplication) {
  if (application.operation?.locationId) {
    return { ok: true as const, resources: { locationId: application.operation.locationId } }
  }
  const companyId = application.operation?.companyId
  const address = application.verifiedAddress
  if (!companyId || !address) {
    return { ok: false as const, message: 'The company or verified address is missing, so the location was not created.' }
  }
  const externalId = locationLookupId(customerNumberValue)
  const search = externalIdSearch(externalId)
  if (!search) {
    return { ok: false as const, message: 'The location identifier could not be searched. No location was created.' }
  }
  const found = await request<{ companyLocations: { pageInfo: { hasNextPage: boolean }, nodes: Array<{ id: string, externalId: string | null, company: { id: string } | null }> } }>(LOOKUP_LOCATION, { query: search })
  const exact = found.companyLocations.nodes.filter(item => item.externalId === externalId && item.company?.id === companyId)
  const match = singleExternalMatch(exact, found.companyLocations.pageInfo.hasNextPage)
  if (match === 'stop') {
    return { ok: false as const, message: 'More than one location matches this customer. No further location was created.' }
  }
  if (match === 'one') {
    return { ok: true as const, resources: { locationId: exact[0]?.id ?? null } }
  }
  const created = await request<{ companyLocationCreate: { companyLocation: { id: string } | null, userErrors: Array<{ message: string }> } }>(CREATE_LOCATION, {
    companyId,
    input: locationInput(application.businessName, externalId, address),
  })
  if (created.companyLocationCreate.userErrors.length > 0 || !created.companyLocationCreate.companyLocation) {
    return { ok: false as const, message: created.companyLocationCreate.userErrors.map(error => error.message).join(' ') || 'Shopify did not return the location.' }
  }
  return { ok: true as const, resources: { locationId: created.companyLocationCreate.companyLocation.id } }
}

async function ensureContact(request: Graphql, customerId: string, application: DecisionApplication) {
  const companyId = application.operation?.companyId
  if (!companyId) {
    return { ok: false as const, message: 'The company is missing, so the customer was not associated.' }
  }
  if (application.operation?.contactId) {
    return { ok: true as const, resources: { contactId: application.operation.contactId } }
  }
  const access = await readCompanyAccess(request, companyId)
  if (!access.ok) {
    return access
  }
  const existing = access.contacts.find(contact => contact.customerId === customerId)
  if (existing) {
    return { ok: true as const, resources: { contactId: existing.id } }
  }
  const assigned = await request<{ companyAssignCustomerAsContact: { companyContact: { id: string } | null, userErrors: Array<{ message: string }> } }>(ASSIGN_CONTACT, { companyId, customerId })
  if (assigned.companyAssignCustomerAsContact.companyContact) {
    return { ok: true as const, resources: { contactId: assigned.companyAssignCustomerAsContact.companyContact.id } }
  }
  const reread = await readCompanyAccess(request, companyId)
  if (reread.ok) {
    const recovered = reread.contacts.find(contact => contact.customerId === customerId)
    if (recovered) {
      return { ok: true as const, resources: { contactId: recovered.id } }
    }
  }
  return { ok: false as const, message: assigned.companyAssignCustomerAsContact.userErrors.map(error => error.message).join(' ') || 'Shopify did not associate the customer.' }
}

async function ensureOrdering(request: Graphql, application: DecisionApplication) {
  const companyId = application.operation?.companyId
  const contactId = application.operation?.contactId
  const locationId = application.operation?.locationId
  if (!companyId || !contactId || !locationId) {
    return { ok: false as const, message: 'The company contact is missing, so Ordering only was not assigned.' }
  }
  const access = await readCompanyAccess(request, companyId)
  if (!access.ok) {
    return access
  }
  const role = access.roles.find(item => item.name.trim().toLowerCase() === 'ordering only')
  if (!role) {
    return { ok: false as const, message: 'This company has no Ordering only role. No other role was assigned.' }
  }
  const assignments = await readAssignments(request, contactId)
  if (!assignments.ok) {
    return assignments
  }
  const existing = assignments.assignments.find(item => item.locationId === locationId && item.roleName.trim().toLowerCase() === 'ordering only')
  if (existing) {
    return { ok: true as const, resources: { roleAssignmentId: existing.id } }
  }
  const assigned = await request<{ companyContactAssignRole: { companyContactRoleAssignment: { id: string } | null, userErrors: Array<{ message: string }> } }>(ASSIGN_ROLE, {
    companyContactId: contactId,
    companyContactRoleId: role.id,
    companyLocationId: locationId,
  })
  const created = assigned.companyContactAssignRole.companyContactRoleAssignment
  if (!created) {
    return { ok: false as const, message: assigned.companyContactAssignRole.userErrors.map(error => error.message).join(' ') || 'Shopify did not assign Ordering only.' }
  }
  return { ok: true as const, resources: { roleAssignmentId: created.id } }
}

async function revokeOrdering(request: Graphql, application: DecisionApplication) {
  const contactId = application.operation?.contactId ?? application.provision?.contactId
  const locationId = application.operation?.locationId ?? application.provision?.locationId
  if (!contactId || !locationId) {
    return { ok: false as const, message: 'The Ordering assignment could not be identified, so it was not revoked.' }
  }
  const assignments = await readAssignments(request, contactId)
  if (!assignments.ok) {
    return assignments
  }
  const ordering = assignments.assignments.filter(item => item.locationId === locationId && item.roleName.trim().toLowerCase() === 'ordering only')
  if (ordering.length === 0) {
    return { ok: true as const, resources: { roleAssignmentId: null } }
  }
  if (ordering.length > 1) {
    return { ok: false as const, message: 'More than one Ordering assignment was found. None was revoked.' }
  }
  const revoked = await request<{ companyContactRevokeRole: { revokedCompanyContactRoleAssignmentId: string | null, userErrors: Array<{ message: string }> } }>(REVOKE_ROLE, {
    companyContactId: contactId,
    companyContactRoleAssignmentId: ordering[0]!.id,
  })
  if (revoked.companyContactRevokeRole.userErrors.length > 0) {
    return { ok: false as const, message: revoked.companyContactRevokeRole.userErrors.map(error => error.message).join(' ') }
  }
  return { ok: true as const, resources: { roleAssignmentId: null } }
}

async function ensureMarket(request: Graphql, customerNumberValue: string, application: DecisionApplication, now: number) {
  const locationId = application.operation?.locationId
  const operationId = application.operation?.operationId
  if (!locationId || !operationId) {
    return { ok: false as const, message: 'The location is missing, so the professional market was not changed.' }
  }
  const acquired = await acquireMarketLock(request, operationId, customerNumberValue, now)
  if (!acquired.ok) {
    return acquired
  }
  try {
    const before = await readMarket(request)
    if (!before.ok) {
      return before
    }
    const plan = marketMembershipPlan(before.membership, locationId)
    if (!plan.ok) {
      return { ok: false as const, message: plan.reason === 'truncated'
        ? 'The professional market has more locations than this update can read. It was not changed.'
        : 'The professional market location could not be confirmed. It was not changed.' }
    }
    if (plan.add) {
      const added = await addLocations(request, before.marketId, [locationId])
      if (!added.ok) {
        return added
      }
    }
    const after = await readMarket(request)
    if (!after.ok) {
      return after
    }
    if (!marketStillContains(after.membership, plan.requiredIds)) {
      const missing = plan.requiredIds.filter(id => !after.membership.ids.includes(id))
      const repaired = await addLocations(request, before.marketId, missing)
      if (!repaired.ok) {
        return repaired
      }
      const checked = await readMarket(request)
      if (!checked.ok || !marketStillContains(checked.membership, plan.requiredIds)) {
        return { ok: false as const, message: 'The professional market did not keep every location. Approval has not been recorded.' }
      }
    }
    return { ok: true as const, resources: {} }
  }
  finally {
    await releaseMarketLock(request, operationId, customerNumberValue)
  }
}

async function removeDedicatedMarket(request: Graphql, customerNumberValue: string, customerId: string, application: DecisionApplication, now: number) {
  const locationId = application.operation?.locationId
  const companyId = application.operation?.companyId
  const contactId = application.operation?.contactId
  const operationId = application.operation?.operationId
  if (!locationId || !companyId || !contactId || !operationId) {
    return { ok: false as const, message: 'The company location could not be identified, so the professional market was not changed.' }
  }
  const ordering = await orderingCleared(request, contactId, locationId)
  if (!ordering.ok) {
    return ordering
  }
  const retention = await readLocationRetention(request, customerNumberValue, customerId, companyId, contactId, locationId)
  if (!retention.ok) {
    return retention
  }
  if (retention.retention === 'unreadable') {
    return { ok: false as const, message: 'The company contacts could not be read completely. The professional market was not changed.' }
  }
  if (retention.retention !== 'remove') {
    return { ok: true as const, resources: {} }
  }
  const acquired = await acquireMarketLock(request, operationId, customerNumberValue, now)
  if (!acquired.ok) {
    return acquired
  }
  try {
    const before = await readMarket(request)
    if (!before.ok) {
      return before
    }
    const plan = marketRemovalPlan(before.membership, locationId)
    if (!plan.ok) {
      return { ok: false as const, message: plan.reason === 'truncated'
        ? 'The professional market has more locations than this update can read. It was not changed.'
        : 'The professional market location could not be confirmed. It was not changed.' }
    }
    if (plan.remove) {
      const removed = await removeLocations(request, before.marketId, [locationId])
      if (!removed.ok) {
        return removed
      }
    }
    const after = await readMarket(request)
    if (!after.ok) {
      return after
    }
    if (!marketStillContains(after.membership, plan.remainingIds) || after.membership.ids.includes(locationId)) {
      const missing = plan.remainingIds.filter(id => !after.membership.ids.includes(id))
      const repaired = await addLocations(request, before.marketId, missing)
      if (!repaired.ok) {
        return repaired
      }
      const checked = await readMarket(request)
      if (!checked.ok || !marketStillContains(checked.membership, plan.remainingIds) || checked.membership.ids.includes(locationId)) {
        return { ok: false as const, message: 'The professional market did not keep the other locations. Suspension has not been recorded.' }
      }
    }
    return { ok: true as const, resources: {} }
  }
  finally {
    await releaseMarketLock(request, operationId, customerNumberValue)
  }
}

async function confirmSuspendedAccess(request: Graphql, customerNumberValue: string, customerId: string, application: DecisionApplication) {
  const locationId = application.operation?.locationId
  const companyId = application.operation?.companyId
  const contactId = application.operation?.contactId
  if (!locationId || !companyId || !contactId) {
    return { ok: false as const, message: 'The company location could not be identified, so suspension was not recorded.' }
  }
  const ordering = await orderingCleared(request, contactId, locationId)
  if (!ordering.ok) {
    return ordering
  }
  const retention = await readLocationRetention(request, customerNumberValue, customerId, companyId, contactId, locationId)
  if (!retention.ok) {
    return retention
  }
  const market = await readMarket(request)
  if (!market.ok) {
    return market
  }
  if (retention.retention === 'unreadable') {
    return { ok: false as const, message: 'The company contacts could not be read completely. Suspension has not been recorded.' }
  }
  if (retention.retention === 'remove') {
    if (market.membership.truncated || market.membership.ids.includes(locationId)) {
      return { ok: false as const, message: 'The dedicated location is still in the professional market. Suspension has not been recorded.' }
    }
    const prices = await readVariantPrices(request, locationId)
    const observed = cataloguePricesConfirmed(prices.variants, GENIUS_WEFT_RETAIL_AMOUNTS, 'retail')
    if (!observed.ok) {
      return { ok: false as const, message: 'Shopify still returned a professional price for this location. Suspension has not been recorded.' }
    }
    return { ok: true as const, resources: {}, price: { amount: observed.amount, currency: observed.currency } }
  }
  if (!market.membership.ids.includes(locationId)) {
    return { ok: false as const, message: 'A shared location is no longer in the professional market. Suspension has not been recorded.' }
  }
  return { ok: true as const, resources: {} }
}

async function readLocationRetention(request: Graphql, customerNumberValue: string, customerId: string, companyId: string, contactId: string, locationId: string) {
  const location = await request<{ companyLocation: { id: string, externalId: string | null, company: { id: string } | null } | null }>(READ_LOCATION, { id: locationId })
  if (!location.companyLocation || location.companyLocation.company?.id !== companyId) {
    return { ok: false as const, message: 'The company location could not be confirmed, so the professional market was not changed.' }
  }
  const access = await readCompanyAccess(request, companyId)
  if (!access.ok) {
    return access
  }
  let otherOrderingContacts = 0
  for (const contact of access.contacts) {
    if (contact.id === contactId || contact.customerId === customerId) {
      continue
    }
    const assignments = await readAssignments(request, contact.id)
    if (!assignments.ok) {
      return assignments
    }
    if (assignments.assignments.some(item => item.locationId === locationId && item.roleName.trim().toLowerCase() === 'ordering only')) {
      otherOrderingContacts += 1
    }
  }
  return {
    ok: true as const,
    retention: locationRetention({
      customerNumber: customerNumberValue,
      externalId: location.companyLocation.externalId,
      otherOrderingContacts,
      contactsReadable: true,
    }),
  }
}

async function orderingCleared(request: Graphql, contactId: string, locationId: string) {
  const assignments = await readAssignments(request, contactId)
  if (!assignments.ok) {
    return assignments
  }
  if (assignments.assignments.some(item => item.locationId === locationId && item.roleName.trim().toLowerCase() === 'ordering only')) {
    return { ok: false as const, message: 'Ordering only is still assigned, so the professional market was not changed.' }
  }
  return { ok: true as const }
}

interface VariantPriceNode {
  sku: string | null
  price: string
  contextualPricing: { price: { amount: string, currencyCode: string } | null } | null
}

async function readVariantPrices(request: Graphql, locationId: string) {
  const result = await request<{ productVariants: { nodes: VariantPriceNode[] } }>(READ_PRICE, {
    query: 'sku:IK-GW-20-001 OR sku:IK-GW-22-001 OR sku:IK-GW-24-001',
    locationId,
  })
  return { ok: true as const, variants: variantsFrom(result.productVariants.nodes) }
}

function variantsFrom(nodes: VariantPriceNode[]) {
  return nodes.flatMap(node => node.sku ? [{
    sku: node.sku,
    retailAmount: node.price,
    contextualAmount: node.contextualPricing?.price?.amount ?? null,
    currencyCode: node.contextualPricing?.price?.currencyCode ?? null,
  }] : [])
}

async function ensurePrice(request: Graphql, application: DecisionApplication) {
  const locationId = application.operation?.locationId
  if (!locationId) {
    return { ok: false as const, message: 'The location is missing, so Shopify’s professional price was not read.' }
  }
  const prices = await readVariantPrices(request, locationId)
  const observed = cataloguePricesConfirmed(prices.variants, GENIUS_WEFT_PROFESSIONAL_AMOUNTS, 'professional')
  if (!observed.ok) {
    return { ok: false as const, message: 'Shopify did not return the professional prices for this location. The decision has not been recorded.' }
  }
  return { ok: true as const, resources: {}, price: { amount: observed.amount, currency: observed.currency } }
}

async function findCompany(request: Graphql, externalId: string) {
  const search = externalIdSearch(externalId)
  if (!search) {
    return 'stop' as const
  }
  const result = await request<{ companies: { pageInfo: { hasNextPage: boolean }, nodes: Array<{ id: string, externalId: string | null, locations: { pageInfo: { hasNextPage: boolean }, nodes: Array<{ id: string, externalId: string | null }> } }> } }>(LOOKUP_COMPANY, { query: search })
  const exact = result.companies.nodes.filter(company => company.externalId === externalId)
  const match = singleExternalMatch(exact, result.companies.pageInfo.hasNextPage)
  if (match === 'stop') {
    return 'stop' as const
  }
  if (match === 'missing') {
    return null
  }
  const company = exact[0]
  if (company?.locations.pageInfo.hasNextPage) {
    return 'stop'
  }
  const location = company?.locations.nodes.find(item => item.externalId === `${externalId}-location`) ?? null
  return { id: company?.id ?? '', locationId: location?.id ?? null }
}

async function readCompanyAccess(request: Graphql, companyId: string) {
  const result = await request<{ company: { contactRoles: { pageInfo: { hasNextPage: boolean }, nodes: Array<{ id: string, name: string }> }, contacts: { pageInfo: { hasNextPage: boolean }, nodes: Array<{ id: string, customer: { id: string } | null }> } } | null }>(READ_COMPANY_ACCESS, { id: companyId })
  if (!result.company || result.company.contactRoles.pageInfo.hasNextPage || result.company.contacts.pageInfo.hasNextPage) {
    return { ok: false as const, message: 'The company contacts could not be read completely. No role was changed.' }
  }
  return {
    ok: true as const,
    roles: result.company.contactRoles.nodes,
    contacts: result.company.contacts.nodes.map(contact => ({ id: contact.id, customerId: contact.customer?.id ?? null })),
  }
}

async function readAssignments(request: Graphql, contactId: string) {
  const result = await request<{ companyContact: { roleAssignments: { pageInfo: { hasNextPage: boolean }, nodes: Array<{ id: string, role: { name: string | null } | null, companyLocation: { id: string } | null }> } } | null }>(READ_ROLES, { id: contactId })
  if (!result.companyContact || result.companyContact.roleAssignments.pageInfo.hasNextPage) {
    return { ok: false as const, message: 'The contact roles could not be read completely. No role was changed.' }
  }
  return {
    ok: true as const,
    assignments: result.companyContact.roleAssignments.nodes.map(assignment => ({
      id: assignment.id,
      roleName: assignment.role?.name ?? '',
      locationId: assignment.companyLocation?.id ?? '',
    })),
  }
}

async function readMarket(request: Graphql): Promise<{ ok: true, marketId: string, membership: MarketMembership } | { ok: false, message: string }> {
  const result = await request<{ markets: { pageInfo: { hasNextPage: boolean }, nodes: Array<{ id: string, handle: string, conditions: { companyLocationsCondition: { companyLocations: { pageInfo: { hasNextPage: boolean }, nodes: Array<{ id: string }> } } | null } | null }> } }>(READ_MARKET)
  const matches = result.markets.nodes.filter(market => market.handle === PROFESSIONAL_MARKET_HANDLE)
  if (result.markets.pageInfo.hasNextPage || matches.length !== 1) {
    return { ok: false, message: 'The professional market could not be identified. It was not changed.' }
  }
  const locations = matches[0]?.conditions?.companyLocationsCondition?.companyLocations
  if (!locations) {
    return { ok: false, message: 'The professional market has no company-location condition. It was not changed.' }
  }
  return {
    ok: true,
    marketId: matches[0]!.id,
    membership: { ids: locations.nodes.map(node => node.id), truncated: locations.pageInfo.hasNextPage },
  }
}

async function removeLocations(request: Graphql, marketId: string, locationIds: string[]) {
  if (locationIds.length === 0) {
    return { ok: true as const }
  }
  const result = await request<{ marketUpdate: { market: { id: string } | null, userErrors: Array<{ message: string }> } }>(REMOVE_MARKET_LOCATIONS, { id: marketId, locationIds })
  if (result.marketUpdate.userErrors.length > 0 || !result.marketUpdate.market) {
    return { ok: false as const, message: result.marketUpdate.userErrors.map(error => error.message).join(' ') || 'Shopify did not update the professional market.' }
  }
  return { ok: true as const }
}

async function addLocations(request: Graphql, marketId: string, locationIds: string[]) {
  if (locationIds.length === 0) {
    return { ok: true as const }
  }
  const result = await request<{ marketUpdate: { market: { id: string } | null, userErrors: Array<{ message: string }> } }>(ADD_MARKET_LOCATIONS, { id: marketId, locationIds })
  if (result.marketUpdate.userErrors.length > 0 || !result.marketUpdate.market) {
    return { ok: false as const, message: result.marketUpdate.userErrors.map(error => error.message).join(' ') || 'Shopify did not update the professional market.' }
  }
  return { ok: true as const }
}

async function acquireMarketLock(request: Graphql, operationId: string, customerNumberValue: string, now: number) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const lock = await readLock(request)
    if (!lock.ok) {
      return lock
    }
    const move = marketLockMove(lock.lock, operationId, customerNumberValue, now + attempt)
    if (move === 'invalid') {
      return { ok: false as const, message: 'The market lock could not be used.' }
    }
    if (move === 'proceed') {
      return { ok: true as const }
    }
    if (move === 'wait') {
      await delay(400)
      continue
    }
    const written = await writeLock(request, lock.shopId, heldMarketLock(operationId, customerNumberValue, new Date(now).toISOString()), lock.digest)
    if (written === 'saved') {
      return { ok: true as const }
    }
    if (written === 'lost') {
      await delay(200)
      continue
    }
    return { ok: false as const, message: 'The professional market lock could not be acquired. No market change was made.' }
  }
  return { ok: false as const, message: 'Another decision is updating the professional market. Resume this decision when it has finished.' }
}

async function releaseMarketLock(request: Graphql, operationId: string, customerNumberValue: string) {
  const lock = await readLock(request)
  if (!lock.ok || lock.lock.operationId !== operationId || lock.lock.customerNumber !== customerNumberValue) {
    return
  }
  await writeLock(request, lock.shopId, { state: 'idle', operationId: null, customerNumber: null, heldAt: null }, lock.digest)
}

async function readLock(request: Graphql) {
  const result = await request<{ shop: { id: string, metafield: { value: string, compareDigest: string } | null } }>(READ_LOCK)
  const lock = parseMarketLock(result.shop.metafield?.value ?? null)
  if (!lock) {
    return { ok: false as const, message: 'The professional market lock could not be read. No market change was made.' }
  }
  return { ok: true as const, shopId: result.shop.id, lock, digest: result.shop.metafield?.compareDigest ?? null }
}

async function writeLock(request: Graphql, shopId: string, lock: ReturnType<typeof heldMarketLock>, digest: string | null) {
  const result = await request<{ metafieldsSet: { metafields: Array<{ compareDigest: string }> | null, userErrors: Array<{ code?: string | null }> } }>(SET_APPLICATION, {
    metafields: [{
      ownerId: shopId,
      namespace: PROFESSIONAL_APPLICATION_NAMESPACE,
      key: PROFESSIONAL_MARKET_LOCK_KEY,
      type: 'json',
      value: marketLockValue(lock),
      compareDigest: digest,
    }],
  })
  if (claimWasLost(result.metafieldsSet.userErrors.map(error => error.code ?? ''))) {
    return 'lost' as const
  }
  if (result.metafieldsSet.userErrors.length > 0 || !result.metafieldsSet.metafields?.[0]) {
    return 'failed' as const
  }
  return 'saved' as const
}

async function readApplication(request: Graphql, customerId: string): Promise<{ ok: true, customerId: string, email: string | null, application: DecisionApplication, digest: string | null } | { ok: false, status: number, message: string }> {
  const result = await request<{ customer: { id: string, email: string | null, metafield: { value: string, compareDigest: string } | null } | null }>(READ_APPLICATION, { id: customerId })
  if (!result.customer) {
    return { ok: false, status: 404, message: 'That customer was not found.' }
  }
  if (!result.customer.metafield?.value) {
    return { ok: false, status: 409, message: 'This customer has no professional application.' }
  }
  const application = parseDecisionApplication(result.customer.metafield.value)
  if (!application) {
    return { ok: false, status: 409, message: 'The stored application could not be read, so it was not changed.' }
  }
  return { ok: true, customerId: result.customer.id, email: result.customer.email, application, digest: result.customer.metafield.compareDigest }
}

async function writeApplication(request: Graphql, customerId: string, application: DecisionApplication, digest: string | null): Promise<{ ok: true, application: DecisionApplication, digest: string } | { ok: false, lost: boolean, message: string }> {
  const result = await request<{ metafieldsSet: { metafields: Array<{ compareDigest: string }> | null, userErrors: Array<{ message: string, code?: string | null }> } }>(SET_APPLICATION, {
    metafields: [{
      ownerId: customerId,
      namespace: PROFESSIONAL_APPLICATION_NAMESPACE,
      key: PROFESSIONAL_APPLICATION_KEY,
      type: PROFESSIONAL_APPLICATION_TYPE,
      value: decisionMetafieldValue(application),
      compareDigest: digest,
    }],
  })
  const codes = result.metafieldsSet.userErrors.map(error => error.code ?? '')
  if (claimWasLost(codes)) {
    return { ok: false, lost: true, message: 'The application changed.' }
  }
  const nextDigest = result.metafieldsSet.metafields?.[0]?.compareDigest
  if (result.metafieldsSet.userErrors.length > 0 || !nextDigest) {
    return { ok: false, lost: false, message: result.metafieldsSet.userErrors.map(error => error.message).join(' ') || 'The application could not be saved.' }
  }
  return { ok: true, application, digest: nextDigest }
}

async function markInterrupted(request: Graphql, customerId: string, application: DecisionApplication, digest: string | null, message: string): Promise<DecisionOutcome> {
  const interrupted = interruptOperation(application, new Date().toISOString())
  if (interrupted) {
    await writeApplication(request, customerId, interrupted, digest).catch(() => undefined)
  }
  return {
    status: 409,
    body: {
      status: 'error',
      message: `${message} The decision was not cleared and can be resumed.`,
      operationId: application.operation?.operationId,
      stage: 'interrupted',
    },
  }
}

async function writeAudit(request: Graphql, customerNumberValue: string, entry: DecisionAuditEntry, application: DecisionApplication, reviewerName: string) {
  const existing = await request<{ metaobjectByHandle: { fields: Array<{ key: string, value: string | null }> } | null }>(READ_REVIEW, {
    handle: { type: PROFESSIONAL_REVIEW_TYPE, handle: reviewHandle(customerNumberValue) },
  }).catch(() => null)
  const fields = new Map(existing?.metaobjectByHandle?.fields.map(field => [field.key, field.value]) ?? [])
  const audit = appendAudit(fields.get('audit') ?? null, { ...entry, reviewerId: entry.reviewerId })
  const updates = [
    { key: 'audit', value: audit },
    { key: 'status', value: application.status },
    { key: 'customer_decision_reason', value: application.customerDecisionReason ?? '' },
    { key: 'company_id', value: application.provision?.companyId ?? '' },
    { key: 'location_id', value: application.provision?.locationId ?? '' },
    { key: 'contact_id', value: application.provision?.contactId ?? '' },
    { key: 'role_assignment_id', value: application.provision?.roleAssignmentId ?? '' },
    { key: 'operation_claim', value: JSON.stringify({ state: 'idle', action: null, operationId: null, reviewerId: entry.reviewerId, reviewerName }) },
  ]
  if (application.verifiedAddress) {
    updates.push(
      { key: 'verified_address1', value: application.verifiedAddress.address1 },
      { key: 'verified_city', value: application.verifiedAddress.city },
      { key: 'verified_postcode', value: application.verifiedAddress.postcode },
      { key: 'verified_country', value: application.verifiedAddress.countryCode },
    )
  }
  await writeReviewFields(request, customerNumberValue, updates)
  void parseAudit(audit)
}

async function writeReviewFields(request: Graphql, customerNumberValue: string, fields: Array<{ key: string, value: string }>) {
  await request(UPDATE_REVIEW, {
    handle: { type: PROFESSIONAL_REVIEW_TYPE, handle: reviewHandle(customerNumberValue) },
    metaobject: { fields },
  })
}

function locationInput(businessName: string, externalId: string, address: NonNullable<DecisionApplication['verifiedAddress']>) {
  return {
    name: businessName,
    externalId,
    billingSameAsShipping: true,
    shippingAddress: {
      address1: address.address1,
      city: address.city,
      zip: address.postcode,
      countryCode: address.countryCode,
    },
    buyerExperienceConfiguration: { checkoutToDraft: false, editableShippingAddress: true },
  }
}

function resultingStatus(action: ReviewAction): DecisionApplication['status'] {
  if (action === 'approve' || action === 'reinstate') {
    return 'approved'
  }
  if (action === 'decline') {
    return 'declined'
  }
  if (action === 'suspend') {
    return 'suspended'
  }
  return 'pending'
}

function customerNumber(customerId: string): string {
  return customerId.replace('gid://shopify/Customer/', '')
}

function failure(status: number, message: string): DecisionOutcome {
  return { status, body: { status: 'error', message } }
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}
