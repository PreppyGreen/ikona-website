import { assessCheckoutUrl, decimalAmount } from './basket.ts'
import { priceForAudience } from './pricing.ts'
import { sanitiseShopifyText } from './sanitize.ts'
import type { Money } from './types.ts'

export interface CompanyContactLocation {
  id: string
  name: string
}

export interface CompanyContactRecord {
  companyName: string | null
  locations: CompanyContactLocation[]
}

export type ProfessionalEligibility =
  | { eligible: true, locationId: string, locationName: string }
  | { eligible: false, reason: 'retail' | 'ambiguous' | 'unreadable' }

export interface CataloguePrice {
  id: string
  sku: string
  price: Money
}

export interface ProfessionalPrice {
  sku: string
  retail: Money
  professional: Money | null
  trade: boolean
}

const SKU = /^IK-(?:GW|NA|IT)-(?:20|22|24)-00[1-6]$/

export function professionalEligibility(contacts: CompanyContactRecord[] | null): ProfessionalEligibility {
  if (contacts === null) {
    return { eligible: false, reason: 'unreadable' }
  }
  const locations = new Map<string, CompanyContactLocation>()
  for (const contact of contacts) {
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
  return { eligible: true, locationId: location.id, locationName: location.name }
}

export function parseCompanyContacts(value: unknown): CompanyContactRecord[] | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const customer = (value as { customer?: unknown }).customer
  if (customer === null) {
    return []
  }
  if (!customer || typeof customer !== 'object') {
    return null
  }
  const connection = (customer as { companyContacts?: unknown }).companyContacts
  if (!connection || typeof connection !== 'object') {
    return null
  }
  const page = connection as { pageInfo?: { hasNextPage?: unknown }, nodes?: unknown }
  if (page.pageInfo?.hasNextPage === true || !Array.isArray(page.nodes)) {
    return null
  }
  const contacts: CompanyContactRecord[] = []
  for (const node of page.nodes) {
    if (!node || typeof node !== 'object') {
      return null
    }
    const record = node as { company?: { name?: unknown } | null, locations?: { pageInfo?: { hasNextPage?: unknown }, nodes?: unknown } }
    if (record.locations?.pageInfo?.hasNextPage === true || !Array.isArray(record.locations?.nodes)) {
      return null
    }
    const locations: CompanyContactLocation[] = []
    for (const location of record.locations.nodes) {
      if (!location || typeof location !== 'object') {
        return null
      }
      const item = location as { id?: unknown, name?: unknown }
      if (typeof item.id !== 'string' || typeof item.name !== 'string' || item.id.length === 0 || item.name.length === 0) {
        return null
      }
      locations.push({ id: item.id, name: item.name })
    }
    contacts.push({
      companyName: typeof record.company?.name === 'string' ? record.company.name : null,
      locations,
    })
  }
  return contacts
}

export function parseProfessionalCatalogue(value: unknown): CataloguePrice[] | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const record = value as { genius?: unknown, nanos?: unknown, tapes?: unknown }
  const groups = [record.genius, record.nanos, record.tapes].map(parseProductPrices)
  if (groups.some(group => group === null)) {
    return null
  }
  return groups.flat() as CataloguePrice[]
}

function parseProductPrices(product: unknown): CataloguePrice[] | null {
  if (!product || typeof product !== 'object') {
    return null
  }
  const variants = (product as { variants?: { pageInfo?: { hasNextPage?: unknown }, nodes?: unknown } }).variants
  if (!variants || variants.pageInfo?.hasNextPage === true || !Array.isArray(variants.nodes)) {
    return null
  }
  const prices: CataloguePrice[] = []
  for (const node of variants.nodes) {
    if (!node || typeof node !== 'object') {
      return null
    }
    const item = node as { id?: unknown, sku?: unknown, price?: { amount?: unknown, currencyCode?: unknown } }
    if (typeof item.id !== 'string' || typeof item.sku !== 'string' || item.sku.length === 0) {
      return null
    }
    if (typeof item.price?.amount !== 'string' || typeof item.price.currencyCode !== 'string') {
      return null
    }
    prices.push({ id: item.id, sku: item.sku, price: { amount: item.price.amount, currencyCode: item.price.currencyCode } })
  }
  return prices
}

export function mapProfessionalPrices(input: {
  eligibility: ProfessionalEligibility
  retail: CataloguePrice[]
  contextual: { locationId: string, prices: CataloguePrice[] } | null
}): ProfessionalPrice[] | null {
  const contextual = new Map<string, Money>()
  if (input.contextual && input.eligibility.eligible && input.contextual.locationId === input.eligibility.locationId) {
    for (const price of input.contextual.prices) {
      contextual.set(price.sku, price.price)
    }
  }
  const seen = new Set<string>()
  const prices: ProfessionalPrice[] = []
  for (const retail of input.retail) {
    if (seen.has(retail.sku)) {
      return null
    }
    seen.add(retail.sku)
    const shopify = contextual.get(retail.sku) ?? null
    const displayed = priceForAudience({
      audience: input.eligibility.eligible ? 'professional' : 'retail',
      approvedLocationId: input.eligibility.eligible ? input.eligibility.locationId : null,
      retail: retail.price,
      contextual: shopify && input.eligibility.eligible
        ? { amount: shopify, locationId: input.eligibility.locationId, source: 'shopify' }
        : null,
    })
    prices.push({
      sku: retail.sku,
      retail: retail.price,
      professional: displayed.trade ? displayed.amount : null,
      trade: displayed.trade,
    })
  }
  return prices
}

export function professionalBasketRequest(value: unknown): { sku: string, quantity: number }[] | null {
  const lines = value === undefined
    ? [{ sku: 'IK-GW-20-001', quantity: 1 }, { sku: 'IK-GW-22-001', quantity: 1 }]
    : value
  if (!Array.isArray(lines) || lines.length === 0 || lines.length > 4) {
    return null
  }
  const parsed: { sku: string, quantity: number }[] = []
  for (const line of lines) {
    if (!line || typeof line !== 'object') {
      return null
    }
    const sku = (line as { sku?: unknown }).sku
    const quantity = (line as { quantity?: unknown }).quantity
    if (typeof sku !== 'string' || !SKU.test(sku) || typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > 3) {
      return null
    }
    parsed.push({ sku, quantity })
  }
  return parsed
}

export function buyerIdentityFor(eligibility: ProfessionalEligibility, accessToken: string): {
  countryCode: 'GB'
  customerAccessToken: string | null
  companyLocationId: string | null
} {
  if (!eligibility.eligible || accessToken.length === 0) {
    return { countryCode: 'GB', customerAccessToken: null, companyLocationId: null }
  }
  return { countryCode: 'GB', customerAccessToken: accessToken, companyLocationId: eligibility.locationId }
}

function minorUnits(amount: string | null | undefined): number | null {
  const normalised = decimalAmount(amount)
  if (!normalised || normalised.startsWith('-')) {
    return null
  }
  const [whole, fraction] = normalised.split('.')
  return Number(whole) * 100 + Number(fraction)
}

export function professionalIdentityApplied(input: {
  basket: { countryCode: string | null, purchasingLocationId: string | null } | null
  userErrors: readonly string[]
  approvedLocationId: string
}): boolean {
  return input.userErrors.length === 0
    && input.basket?.countryCode === 'GB'
    && input.basket.purchasingLocationId === input.approvedLocationId
}

export function professionalCheckout(input: {
  basket: {
    checkoutUrl: string
    countryCode: string | null
    purchasingLocationId: string | null
    subtotal: Money
    lines: { sku: string | null, quantity: number, unitPrice: Money | null }[]
  } | null
  userErrors: readonly string[]
  approvedLocationId: string
  expected: readonly { sku: string, quantity: number, amount: string }[]
}): string | null {
  if (!professionalIdentityApplied(input) || !input.basket || input.expected.length === 0) {
    return null
  }
  if (!assessCheckoutUrl(input.basket.checkoutUrl).valid) {
    return null
  }
  if (input.basket.lines.length !== input.expected.length) {
    return null
  }
  let total = 0
  for (const expected of input.expected) {
    const line = input.basket.lines.find(item => item.sku === expected.sku)
    const unit = minorUnits(line?.unitPrice?.amount)
    const wanted = minorUnits(expected.amount)
    if (!line || line.quantity !== expected.quantity || unit === null || wanted === null || unit !== wanted) {
      return null
    }
    if (line.unitPrice?.currencyCode !== 'GBP') {
      return null
    }
    total += unit * line.quantity
  }
  const subtotal = minorUnits(input.basket.subtotal.amount)
  if (subtotal === null || input.basket.subtotal.currencyCode !== 'GBP' || subtotal !== total) {
    return null
  }
  return input.basket.checkoutUrl
}

export function professionalCartObservation(input: {
  basket: {
    countryCode: string | null
    purchasingLocationId: string | null
    subtotal: Money
    lines: { sku: string | null, quantity: number, unitPrice: Money | null }[]
  } | null
  userErrors: readonly string[]
  warnings: readonly { code: string | null }[]
  approvedLocationId: string
  secrets: readonly string[]
}) {
  return {
    userErrors: input.userErrors.map(message => sanitiseShopifyText(message, input.secrets)),
    warningCodes: input.warnings.map(warning => warning.code),
    countryCode: input.basket?.countryCode ?? null,
    purchasingCompanyPresent: Boolean(input.basket?.purchasingLocationId),
    locationMatches: input.basket?.purchasingLocationId === input.approvedLocationId,
    lines: (input.basket?.lines ?? []).map(line => ({
      sku: line.sku,
      quantity: line.quantity,
      unitAmount: decimalAmount(line.unitPrice?.amount),
      currency: line.unitPrice?.currencyCode ?? null,
    })),
    subtotal: input.basket
      ? { amount: decimalAmount(input.basket.subtotal.amount), currency: input.basket.subtotal.currencyCode }
      : null,
  }
}
