import { PROFESSIONAL_APPLICATION_KEY, PROFESSIONAL_APPLICATION_NAMESPACE, parseStoredProfessionalApplication } from '../../../shared/shopify/professional-application'
import { professionalEligibility, type CompanyContactRecord, type ProfessionalApplicationGate, type ProfessionalEligibility } from '../../../shared/shopify/professional-access'
import { PROFESSIONAL_MARKET_HANDLE } from '../../../shared/shopify/professional-desk'
import type { ShopifyEnv } from '../../../shared/shopify/config'
import { ShopifyNotConfiguredError, ShopifyRequestError } from '../../../shared/shopify/errors'
import { queryAdmin } from './admin'

const ACCESS_QUERY = `
  query ProfessionalAccess($id: ID!) {
    customer(id: $id) {
      id
      metafield(namespace: "${PROFESSIONAL_APPLICATION_NAMESPACE}", key: "${PROFESSIONAL_APPLICATION_KEY}") { type value }
      companyContactProfiles {
        company { name }
        roleAssignments(first: 10) {
          pageInfo { hasNextPage }
          nodes {
            role { name }
            companyLocation { id name }
          }
        }
      }
    }
    markets(first: 10) {
      pageInfo { hasNextPage }
      nodes {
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

interface AccessPayload {
  customer: {
    id: string
    metafield: { type: string | null, value: string | null } | null
    companyContactProfiles: Array<{
      company: { name: string | null } | null
      roleAssignments: {
        pageInfo: { hasNextPage: boolean }
        nodes: Array<{ role: { name: string | null } | null, companyLocation: { id: string, name: string } | null }>
      }
    }>
  } | null
  markets: {
    pageInfo: { hasNextPage: boolean }
    nodes: Array<{
      handle: string
      conditions: {
        companyLocationsCondition: {
          companyLocations: { pageInfo: { hasNextPage: boolean }, nodes: Array<{ id: string }> }
        } | null
      } | null
    }>
  }
}

export async function readStoredProfessionalAccess(input: {
  env: ShopifyEnv
  customerId: string
  fetchImpl?: typeof fetch
}): Promise<ProfessionalEligibility> {
  try {
    const result = await queryAdmin<AccessPayload>(input.env, ACCESS_QUERY, { id: input.customerId }, input.fetchImpl)
    if (result.data.customer?.id !== input.customerId) {
      return { eligible: false, reason: 'unreadable' }
    }
    return professionalAccessFromPayload(result.data)
  }
  catch (error) {
    if (error instanceof ShopifyRequestError || error instanceof ShopifyNotConfiguredError) {
      return { eligible: false, reason: 'unreadable' }
    }
    throw error
  }
}

export function professionalAccessFromPayload(data: AccessPayload): ProfessionalEligibility {
  const customer = data.customer
  if (!customer) {
    return { eligible: false, reason: 'unreadable' }
  }
  let applicationStatus: ProfessionalApplicationGate = 'not-applied'
  if (customer.metafield) {
    const stored = customer.metafield.type === 'json' && typeof customer.metafield.value === 'string'
      ? parseStoredProfessionalApplication(customer.metafield.value)
      : null
    applicationStatus = stored?.status ?? 'unreadable'
  }
  let rolesUnreadable = false
  const contacts: CompanyContactRecord[] = []
  const orderingLocationIds: string[] = []
  for (const profile of customer.companyContactProfiles ?? []) {
    if (profile.roleAssignments.pageInfo.hasNextPage) {
      rolesUnreadable = true
    }
    const locations = []
    for (const assignment of profile.roleAssignments.nodes) {
      const location = assignment.companyLocation
      if (!location?.id || !location.name) {
        continue
      }
      locations.push({ id: location.id, name: location.name })
      if (assignment.role?.name && /^ordering\b/i.test(assignment.role.name)) {
        orderingLocationIds.push(location.id)
      }
    }
    contacts.push({ companyName: profile.company?.name ?? null, locations })
  }
  const selected = data.markets.nodes.filter(market => market.handle === PROFESSIONAL_MARKET_HANDLE)
  const marketLocations = selected.length === 1
    ? selected[0]?.conditions?.companyLocationsCondition?.companyLocations ?? null
    : null
  const marketUnreadable = data.markets.pageInfo.hasNextPage || selected.length !== 1 || marketLocations === null || marketLocations.pageInfo.hasNextPage
  return professionalEligibility({
    contacts: rolesUnreadable ? null : contacts,
    applicationStatus,
    marketLocationIds: marketUnreadable || !marketLocations ? null : marketLocations.nodes.map(node => node.id),
    orderingLocationIds: rolesUnreadable ? null : orderingLocationIds,
  })
}
