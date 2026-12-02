import { adminRequest } from '../../../shared/shopify/clients'
import { queryAdmin } from './admin'
import { parseDecisionApplication, operationObservation, parseAudit } from '../../../shared/shopify/professional-decision'
import { PROFESSIONAL_APPLICATION_KEY, PROFESSIONAL_APPLICATION_NAMESPACE, PROFESSIONAL_APPLICATION_STATUSES, type ProfessionalApplicationStatus } from '../../../shared/shopify/professional-application'
import {
  DESK_PAGE_SIZE,
  PROFESSIONAL_MARKET_HANDLE,
  PROFESSIONAL_MARKET_NAME,
  customerIdFromNumber,
  deskDetailFromApplication,
  unprovisionedQueue,
  type DeskCompanyRole,
  type DeskDetail,
  type DeskQueuePage,
  type DeskQueueRecord,
  type DeskStatusFilter,
} from '../../../shared/shopify/professional-desk'
import { PROFESSIONAL_REVIEW_TYPE, reviewHandle, reviewIndexRecovery, reviewQueueQuery } from '../../../shared/shopify/professional-review'
import { ensureReviewIndex } from './professional-review-index'
import type { ShopifyEnv } from '../../../shared/shopify/config'
import { ShopifyRequestError } from '../../../shared/shopify/errors'
import { deskFailureStatus, type DeskAuthSuccess } from './professional-desk-auth'

const CUSTOMER_QUERY = `
  query ProfessionalDeskCustomer($id: ID!) {
    customer(id: $id) {
      id
      email
      firstName
      lastName
      metafield(namespace: "${PROFESSIONAL_APPLICATION_NAMESPACE}", key: "${PROFESSIONAL_APPLICATION_KEY}") { value }
      companyContactProfiles {
        company { name }
        roleAssignments(first: 10) {
          pageInfo { hasNextPage }
          nodes { role { name } companyLocation { id name } }
        }
      }
    }
  }
`

const MARKET_QUERY = `
  query ProfessionalDeskMarket {
    markets(first: 10) {
      pageInfo { hasNextPage }
      nodes {
        name
        handle
        conditions {
          companyLocationsCondition {
            companyLocations(first: 20) {
              pageInfo { hasNextPage }
              nodes { id }
            }
          }
        }
      }
    }
  }
`

const REVIEW_QUERY = `
  query ProfessionalDeskReview($handle: MetaobjectHandleInput!) {
    metaobjectByHandle(handle: $handle) { id fields { key value } }
  }
`

const QUEUE_QUERY = `
  query ProfessionalReviewQueue($type: String!, $query: String, $after: String) {
    page: metaobjects(type: $type, first: ${DESK_PAGE_SIZE}, after: $after, query: $query, sortKey: "updated_at", reverse: false) {
      pageInfo { hasNextPage endCursor }
      nodes { fields { key value } }
    }
    pending: metaobjects(type: $type, first: 50, query: "fields.status:pending") { pageInfo { hasNextPage } nodes { id } }
    approved: metaobjects(type: $type, first: 50, query: "fields.status:approved") { pageInfo { hasNextPage } nodes { id } }
    declined: metaobjects(type: $type, first: 50, query: "fields.status:declined") { pageInfo { hasNextPage } nodes { id } }
    suspended: metaobjects(type: $type, first: 50, query: "fields.status:suspended") { pageInfo { hasNextPage } nodes { id } }
  }
`

interface CustomerPayload {
  customer: {
    id: string
    email: string | null
    firstName: string | null
    lastName: string | null
    metafield: { value: string } | null
    companyContactProfiles: Array<{
      company: { name: string | null } | null
      roleAssignments: {
        pageInfo: { hasNextPage: boolean }
        nodes: Array<{ role: { name: string | null } | null, companyLocation: { id: string, name: string } | null }>
      }
    }>
  } | null
}

interface MarketPayload {
  markets: {
    pageInfo: { hasNextPage: boolean }
    nodes: Array<{
      name: string
      handle: string
      conditions: {
        companyLocationsCondition: {
          companyLocations: { pageInfo: { hasNextPage: boolean }, nodes: Array<{ id: string }> }
        } | null
      } | null
    }>
  }
}

interface ReviewNode {
  fields: Array<{ key: string, value: string | null }>
}

function fieldMap(node: ReviewNode): Map<string, string> {
  return new Map(node.fields.flatMap(field => field.value ? [[field.key, field.value] as const] : []))
}

function queueRecord(node: ReviewNode): DeskQueueRecord | null {
  const fields = fieldMap(node)
  const status = PROFESSIONAL_APPLICATION_STATUSES.find(item => item === fields.get('status'))
  const customerNumber = fields.get('customer_id') ?? ''
  const submittedAt = fields.get('submitted_at') ?? ''
  if (!status || !/^\d{1,20}$/.test(customerNumber) || Number.isNaN(Date.parse(submittedAt))) {
    return null
  }
  return {
    customerNumber,
    applicantName: fields.get('applicant_name') ?? 'Not recorded',
    businessName: fields.get('business_name') ?? 'Not recorded',
    email: fields.get('email') ?? 'Not recorded',
    submittedAt,
    status,
  }
}

function exactCount(connection: { pageInfo: { hasNextPage: boolean }, nodes: unknown[] }): number | null {
  return connection.pageInfo.hasNextPage ? null : connection.nodes.length
}

function missingReviewIndex(error: unknown): boolean {
  if (!(error instanceof ShopifyRequestError)) {
    return false
  }
  const message = error.message.toLowerCase()
  return message.includes('professional_review') && (
    message.includes('does not exist')
    || message.includes('not found')
    || message.includes('no metaobject definition')
    || message.includes('undefined')
    || message.includes('invalid')
  )
}

export async function readProfessionalDeskQueue(input: {
  auth: DeskAuthSuccess
  env: ShopifyEnv
  filter: DeskStatusFilter
  search: string
  after: string | null
  fetchImpl?: typeof fetch
}): Promise<{ ok: true, queue: DeskQueuePage } | { ok: false, status: 503, reason: string }> {
  try {
    const result = await deskGraphql<{
      page: { pageInfo: { hasNextPage: boolean, endCursor: string | null }, nodes: ReviewNode[] }
      pending: { pageInfo: { hasNextPage: boolean }, nodes: unknown[] }
      approved: { pageInfo: { hasNextPage: boolean }, nodes: unknown[] }
      declined: { pageInfo: { hasNextPage: boolean }, nodes: unknown[] }
      suspended: { pageInfo: { hasNextPage: boolean }, nodes: unknown[] }
    }>(input, QUEUE_QUERY, {
      type: PROFESSIONAL_REVIEW_TYPE,
      query: reviewQueueQuery(input.filter, input.search) || null,
      after: input.after,
    })
    const counts = {
      pending: exactCount(result.pending),
      approved: exactCount(result.approved),
      declined: exactCount(result.declined),
      suspended: exactCount(result.suspended),
    }
    const records = result.page.nodes.map(queueRecord).filter((record): record is DeskQueueRecord => record !== null)
      .toSorted((left, right) => Date.parse(left.submittedAt) - Date.parse(right.submittedAt))
    return {
      ok: true,
      queue: {
        source: 'shopify',
        label: null,
        counts: Object.values(counts).some(count => count === null) ? null : counts as Record<ProfessionalApplicationStatus, number>,
        records,
        page: 1,
        pageCount: 1,
        pageSize: DESK_PAGE_SIZE,
        filter: input.filter,
        search: input.search,
        nextCursor: result.page.pageInfo.hasNextPage ? result.page.pageInfo.endCursor : null,
        refreshedAt: new Date().toISOString(),
      },
    }
  }
  catch (error) {
    if (missingReviewIndex(error)) {
      return {
        ok: true,
        queue: {
          ...unprovisionedQueue(input.filter, input.search),
          refreshedAt: new Date().toISOString(),
        },
      }
    }
    return { ok: false, status: 503, reason: 'The application queue could not be read.' }
  }
}

export async function readProfessionalDeskCustomer(input: {
  auth: DeskAuthSuccess
  env: ShopifyEnv
  customerNumber: string
  fetchImpl?: typeof fetch
}): Promise<{ ok: true, detail: DeskDetail } | { ok: false, status: 401 | 403 | 404 | 503, reason: string }> {
  const customerId = customerIdFromNumber(input.customerNumber)
  if (!customerId) {
    return { ok: false, status: 404, reason: 'That customer number is not valid.' }
  }
  try {
    const customer = await deskGraphql<CustomerPayload>(input, CUSTOMER_QUERY, { id: customerId })
    if (!customer.customer) {
      return { ok: false, status: 404, reason: 'That customer was not found.' }
    }
    const market = await deskGraphql<MarketPayload>(input, MARKET_QUERY)
    let review = await readReviewRecord(input, input.customerNumber)
    const stored = customer.customer.metafield?.value ?? null
    const application = stored ? parseDecisionApplication(stored) : null
    const recovery = reviewIndexRecovery({
      applicationStatus: application?.status ?? null,
      indexStatus: review.status,
    })
    if (application && (recovery === 'create-index' || recovery === 'align-index')) {
      await ensureReviewIndex({
        customerNumber: input.customerNumber,
        application,
        request: (query, variables) => deskGraphql(input, query, variables),
      })
      review = await readReviewRecord(input, input.customerNumber)
    }
    const roles = rolesFrom(customer.customer)
    const markets = market.markets.nodes.filter(item => item.handle === PROFESSIONAL_MARKET_HANDLE)
    const selected = markets.length === 1 ? markets[0] : null
    const locations = selected?.conditions?.companyLocationsCondition?.companyLocations
    const marketUnreadable = market.markets.pageInfo.hasNextPage || markets.length !== 1 || locations?.pageInfo.hasNextPage === true
    const accountName = [customer.customer.firstName, customer.customer.lastName].filter(Boolean).join(' ')
    return {
      ok: true,
      detail: deskDetailFromApplication({
        source: 'shopify',
        authentication: input.auth.mode,
        label: input.auth.mode === 'local-preview' ? 'Local development read. This is not a Shopify Admin session.' : null,
        customerNumber: input.customerNumber,
        accountName: accountName.length > 0 ? accountName : null,
        accountEmail: customer.customer.email,
        application,
        applicationUnreadable: stored !== null && application === null,
        roles: roles.roles,
        rolesUnreadable: roles.unreadable,
        marketName: selected?.name ?? PROFESSIONAL_MARKET_NAME,
        marketLocationIds: marketUnreadable ? null : (locations?.nodes.map(node => node.id) ?? []),
        reviewRecord: review.state,
        reviewIndexStatus: review.status,
        verifiedAddress: application?.verifiedAddress ? `${application.verifiedAddress.address1}, ${application.verifiedAddress.city}, ${application.verifiedAddress.postcode}` : review.verifiedAddress,
        customerDecisionReason: application?.customerDecisionReason ?? review.customerDecisionReason,
        internalNotes: review.internalNotes,
        operationSummary: operationSummary(application?.operation ?? null),
        historyEntries: review.history,
        decisionsEnabled: input.auth.mode === 'staff' && operationObservation(application?.operation ?? null, Date.now()) !== 'active',
        onlyAction: operationObservation(application?.operation ?? null, Date.now()) === 'interrupted' ? application?.operation?.action : undefined,
      }),
    }
  }
  catch (error) {
    const failure = deskFailureStatus(error)
    return failure
  }
}

function rolesFrom(customer: NonNullable<CustomerPayload['customer']>): { roles: DeskCompanyRole[], unreadable: boolean } {
  const roles: DeskCompanyRole[] = []
  for (const profile of customer.companyContactProfiles ?? []) {
    if (profile.roleAssignments.pageInfo.hasNextPage) {
      return { roles: [], unreadable: true }
    }
    if (profile.roleAssignments.nodes.length === 0) {
      roles.push({
        companyName: profile.company?.name ?? null,
        locationId: null,
        locationName: null,
        roleName: null,
      })
    }
    for (const assignment of profile.roleAssignments.nodes) {
      roles.push({
        companyName: profile.company?.name ?? null,
        locationId: assignment.companyLocation?.id ?? null,
        locationName: assignment.companyLocation?.name ?? null,
        roleName: assignment.role?.name ?? null,
      })
    }
  }
  return { roles, unreadable: false }
}

function operationSummary(operation: NonNullable<ReturnType<typeof parseDecisionApplication>>['operation']): string | null {
  if (!operation) {
    return null
  }
  const observed = operationObservation(operation, Date.now())
  const state = observed === 'active' ? 'In progress' : 'Interrupted'
  return `${state}. ${operation.action} is at ${operation.stage}. Reviewer ${operation.reviewerId}. Started ${operation.startedAt}.`
}

async function readReviewRecord(input: {
  auth: DeskAuthSuccess
  env: ShopifyEnv
  fetchImpl?: typeof fetch
}, customerNumber: string): Promise<{
  state: 'absent' | 'present' | 'unreadable'
  status: ProfessionalApplicationStatus | null
  internalNotes: string | null
  customerDecisionReason: string | null
  verifiedAddress: string | null
  history: Array<{ at: string, label: string }>
}> {
  try {
    const result = await deskGraphql<{ metaobjectByHandle: ReviewNode | null }>(input, REVIEW_QUERY, {
      handle: { type: PROFESSIONAL_REVIEW_TYPE, handle: reviewHandle(customerNumber) },
    })
    const review = result.metaobjectByHandle
    if (!review) {
      return { state: 'absent', status: null, internalNotes: null, customerDecisionReason: null, verifiedAddress: null, history: [] }
    }
    const fields = fieldMap(review)
    const status = PROFESSIONAL_APPLICATION_STATUSES.find(item => item === fields.get('status')) ?? null
    const address = [fields.get('verified_address1'), fields.get('verified_city'), fields.get('verified_postcode')].filter(Boolean).join(', ')
    const history = parseAudit(fields.get('audit') ?? null).map(entry => ({
      at: entry.at,
      label: `${entry.outcome} ${entry.action} by ${entry.reviewerId}`,
    }))
    return {
      state: 'present',
      status,
      internalNotes: fields.get('internal_notes') ?? null,
      customerDecisionReason: fields.get('customer_decision_reason') ?? null,
      verifiedAddress: address.length > 0 ? address : null,
      history,
    }
  }
  catch {
    return { state: 'unreadable', status: null, internalNotes: null, customerDecisionReason: null, verifiedAddress: null, history: [] }
  }
}

async function deskGraphql<T>(input: {
  auth: DeskAuthSuccess
  env: ShopifyEnv
  fetchImpl?: typeof fetch
}, query: string, variables?: Record<string, unknown>): Promise<T> {
  if (input.auth.mode === 'staff') {
    if (!input.auth.accessToken) {
      throw new ShopifyRequestError('The staff session could not be confirmed.', { status: 401, requestId: null, codes: ['TOKEN'] })
    }
    const result = await adminRequest<T>({
      storeDomain: input.auth.storeDomain,
      token: input.auth.accessToken,
      query,
      variables,
      fetchImpl: input.fetchImpl,
    })
    return result.data
  }
  const result = await queryAdmin<T>(input.env, query, variables, input.fetchImpl)
  return result.data
}
