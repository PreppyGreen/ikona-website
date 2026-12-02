import { adminRequest } from '../../../shared/shopify/clients'
import { queryAdmin } from './admin'
import { PROFESSIONAL_APPLICATION_KEY, PROFESSIONAL_APPLICATION_NAMESPACE, parseStoredProfessionalApplication } from '../../../shared/shopify/professional-application'
import {
  PROFESSIONAL_MARKET_HANDLE,
  PROFESSIONAL_MARKET_NAME,
  customerIdFromNumber,
  deskDetailFromApplication,
  type DeskCompanyRole,
  type DeskDetail,
} from '../../../shared/shopify/professional-desk'
import { PROFESSIONAL_REVIEW_TYPE, reviewHandle } from '../../../shared/shopify/professional-review'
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
    metaobjectByHandle(handle: $handle) { id }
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
    const review = await readReviewRecord(input, input.customerNumber)
    const roles = rolesFrom(customer.customer)
    const markets = market.markets.nodes.filter(item => item.handle === PROFESSIONAL_MARKET_HANDLE)
    const selected = markets.length === 1 ? markets[0] : null
    const locations = selected?.conditions?.companyLocationsCondition?.companyLocations
    const marketUnreadable = market.markets.pageInfo.hasNextPage || markets.length !== 1 || locations?.pageInfo.hasNextPage === true
    const accountName = [customer.customer.firstName, customer.customer.lastName].filter(Boolean).join(' ')
    const stored = customer.customer.metafield?.value ?? null
    const application = stored ? parseStoredProfessionalApplication(stored) : null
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
        reviewRecord: review,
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

async function readReviewRecord(input: {
  auth: DeskAuthSuccess
  env: ShopifyEnv
  fetchImpl?: typeof fetch
}, customerNumber: string): Promise<'absent' | 'present' | 'unreadable'> {
  try {
    const result = await deskGraphql<{ metaobjectByHandle: { id: string } | null }>(input, REVIEW_QUERY, {
      handle: { type: PROFESSIONAL_REVIEW_TYPE, handle: reviewHandle(customerNumber) },
    })
    return result.metaobjectByHandle ? 'present' : 'absent'
  }
  catch (error) {
    if (error instanceof ShopifyRequestError) {
      return 'unreadable'
    }
    return 'unreadable'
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
