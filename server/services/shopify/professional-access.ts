import { PROFESSIONAL_APPLICATION_KEY, PROFESSIONAL_APPLICATION_NAMESPACE, parseStoredProfessionalApplication, professionalDecisionReason, type StoredProfessionalApplication } from '../../../shared/shopify/professional-application'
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

const UNREADABLE_ACCOUNT: ProfessionalAccountSource = {
  application: null,
  applicationGate: 'unreadable',
  eligibility: { eligible: false, reason: 'unreadable' },
  companyName: null,
  customerDecisionReason: null,
}

export async function readProfessionalAccountSource(input: {
  env: ShopifyEnv
  customerId: string
  fetchImpl?: typeof fetch
}): Promise<ProfessionalAccountSource> {
  try {
    const result = await queryAdmin<AccessPayload>(input.env, ACCESS_QUERY, { id: input.customerId }, input.fetchImpl)
    if (result.data.customer?.id !== input.customerId) {
      return UNREADABLE_ACCOUNT
    }
    return professionalAccountSource(result.data)
  }
  catch (error) {
    if (error instanceof ShopifyRequestError || error instanceof ShopifyNotConfiguredError) {
      return UNREADABLE_ACCOUNT
    }
    throw error
  }
}

export async function readStoredProfessionalAccess(input: {
  env: ShopifyEnv
  customerId: string
  fetchImpl?: typeof fetch
}): Promise<ProfessionalEligibility> {
  return (await readProfessionalAccountSource(input)).eligibility
}

export interface ProfessionalAccountSource {
  application: StoredProfessionalApplication | null
  applicationGate: ProfessionalApplicationGate
  eligibility: ProfessionalEligibility
  companyName: string | null
  customerDecisionReason: string | null
}

export function professionalAccountSource(data: AccessPayload): ProfessionalAccountSource {
  const customer = data.customer
  if (!customer) {
    return {
      application: null,
      applicationGate: 'unreadable',
      eligibility: { eligible: false, reason: 'unreadable' },
      companyName: null,
      customerDecisionReason: null,
    }
  }
  let application: StoredProfessionalApplication | null = null
  let applicationGate: ProfessionalApplicationGate = 'not-applied'
  let customerDecisionReason: string | null = null
  if (customer.metafield) {
    application = customer.metafield.type === 'json' && typeof customer.metafield.value === 'string'
      ? parseStoredProfessionalApplication(customer.metafield.value)
      : null
    applicationGate = application?.status ?? 'unreadable'
    if (application && customer.metafield.value) {
      try {
        const parsed = JSON.parse(customer.metafield.value) as { customerDecisionReason?: unknown }
        customerDecisionReason = professionalDecisionReason(parsed.customerDecisionReason)
      }
      catch {
        customerDecisionReason = null
      }
    }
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
  const eligibility = professionalEligibility({
    contacts: rolesUnreadable ? null : contacts,
    applicationStatus: applicationGate,
    marketLocationIds: marketUnreadable || !marketLocations ? null : marketLocations.nodes.map(node => node.id),
    orderingLocationIds: rolesUnreadable ? null : orderingLocationIds,
  })
  const companyNames = eligibility.eligible
    ? [...new Set(contacts.filter(contact => contact.locations.some(location => location.id === eligibility.locationId)).map(contact => contact.companyName).filter((name): name is string => Boolean(name)))]
    : []
  return {
    application: application ? {
      schemaVersion: application.schemaVersion,
      status: application.status,
      submittedAt: application.submittedAt,
      email: application.email,
      firstName: application.firstName,
      lastName: application.lastName,
      businessName: application.businessName,
      professionalType: application.professionalType,
      postcode: application.postcode,
      methods: [...application.methods],
      instagram: application.instagram,
      website: application.website,
      declarationAcceptedAt: application.declarationAcceptedAt,
    } : null,
    applicationGate,
    eligibility,
    companyName: companyNames.length === 1 ? companyNames[0] ?? null : null,
    customerDecisionReason,
  }
}

export function professionalAccessFromPayload(data: AccessPayload): ProfessionalEligibility {
  return professionalAccountSource(data).eligibility
}
