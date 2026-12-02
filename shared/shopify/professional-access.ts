export interface CompanyContactLocation {
  id: string
  name: string
}

export interface CompanyContactRecord {
  companyName: string | null
  locations: CompanyContactLocation[]
}

export type ProfessionalApplicationGate = 'not-applied' | 'pending' | 'approved' | 'declined' | 'suspended' | 'unreadable'

export interface ProfessionalAccessInput {
  contacts: CompanyContactRecord[] | null
  applicationStatus: ProfessionalApplicationGate
  /** Location ids on the professional market. Null means that read failed. */
  marketLocationIds: string[] | null
  /** Location ids with an Ordering role. Null means that read failed. */
  orderingLocationIds: string[] | null
}

export type ProfessionalEligibility =
  | { eligible: true, locationId: string, locationName: string }
  | { eligible: false, reason: 'retail' | 'ambiguous' | 'unreadable' | 'withheld' | 'market' | 'role' }

const WITHHELD_APPLICATIONS = new Set<ProfessionalApplicationGate>(['pending', 'declined', 'suspended'])

/**
 * One fail-closed decision for the account, product prices, basket identity, checkout, the review desk, and the customer block.
 * A pending, declined, or suspended application does not receive professional pricing, even when a company location exists.
 * A customer who has not applied can still qualify through one Ordering role on the professional market.
 * This does not calculate a discount. Shopify remains the pricing engine.
 */
export function professionalEligibility(input: ProfessionalAccessInput): ProfessionalEligibility {
  if (WITHHELD_APPLICATIONS.has(input.applicationStatus)) {
    return { eligible: false, reason: 'withheld' }
  }
  if (
    input.contacts === null
    || input.applicationStatus === 'unreadable'
    || input.marketLocationIds === null
    || input.orderingLocationIds === null
  ) {
    return { eligible: false, reason: 'unreadable' }
  }
  const locations = new Map<string, CompanyContactLocation>()
  for (const contact of input.contacts) {
    for (const location of contact.locations) {
      locations.set(location.id, location)
    }
  }
  if (locations.size === 0) {
    return { eligible: false, reason: 'retail' }
  }
  if (locations.size > 1) {
    return { eligible: false, reason: 'ambiguous' }
  }
  const location = [...locations.values()][0]
  if (!location?.id.startsWith('gid://shopify/CompanyLocation/')) {
    return { eligible: false, reason: 'unreadable' }
  }
  if (!input.orderingLocationIds.includes(location.id)) {
    return { eligible: false, reason: 'role' }
  }
  if (!input.marketLocationIds.includes(location.id)) {
    return { eligible: false, reason: 'market' }
  }
  return { eligible: true, locationId: location.id, locationName: location.name }
}
