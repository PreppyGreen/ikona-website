import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { classifyCache } from '../../shared/cache/policy'
import { redact } from '../../shared/logging/redact'
import {
  buyerIdentityFor,
  mapProfessionalPrices,
  parseCompanyContacts,
  professionalBasketRequest,
  professionalCartObservation,
  professionalCheckout,
  professionalEligibility,
  professionalIdentityApplied,
} from '../../shared/shopify/professional'

const location = { id: 'gid://shopify/CompanyLocation/45099090250', name: 'IKONA Test Salon UK' }

function contacts(locations = [location]) {
  return parseCompanyContacts({
    customer: {
      companyContacts: {
        pageInfo: { hasNextPage: false },
        nodes: [{ company: { name: 'IKONA Test Salon' }, locations: { pageInfo: { hasNextPage: false }, nodes: locations } }],
      },
    },
  })
}

function access(parsed: ReturnType<typeof contacts>, applicationStatus: 'not-applied' | 'pending' | 'approved' | 'declined' | 'suspended' | 'unreadable' = 'not-applied') {
  const ids = parsed?.flatMap(contact => contact.locations.map(item => item.id)) ?? []
  return professionalEligibility({
    contacts: parsed,
    applicationStatus,
    marketLocationIds: parsed === null ? null : ids,
    orderingLocationIds: parsed === null ? null : ids,
  })
}

describe('professional eligibility and prices', () => {
  it('accepts only the single location Shopify returned for the customer', () => {
    expect(access(contacts())).toEqual({ eligible: true, locationId: location.id, locationName: location.name })
    expect(access(contacts([]))).toEqual({ eligible: false, reason: 'retail' })
    expect(access(contacts([
      location,
      { id: 'gid://shopify/CompanyLocation/2', name: 'Another location' },
    ]))).toEqual({ eligible: false, reason: 'ambiguous' })
    expect(access(null)).toEqual({ eligible: false, reason: 'unreadable' })
    expect(parseCompanyContacts({
      customer: { companyContacts: { pageInfo: { hasNextPage: true }, nodes: [] } },
    })).toBeNull()
  })

  it('withholds professional pricing while an application is pending, declined, or suspended', () => {
    for (const applicationStatus of ['pending', 'declined', 'suspended'] as const) {
      const decision = access(contacts(), applicationStatus)
      expect(decision).toEqual({ eligible: false, reason: 'withheld' })
      expect(buyerIdentityFor(decision, 'server-token').companyLocationId).toBeNull()
    }
    expect(access(contacts(), 'approved')).toEqual({ eligible: true, locationId: location.id, locationName: location.name })
    expect(access(contacts([]), 'approved')).toEqual({ eligible: false, reason: 'retail' })
    expect(access(contacts(), 'not-applied')).toMatchObject({ eligible: true })
    const offMarket = professionalEligibility({
      contacts: contacts(),
      applicationStatus: 'not-applied',
      marketLocationIds: [],
      orderingLocationIds: [location.id],
    })
    expect(offMarket).toEqual({ eligible: false, reason: 'market' })
  })

  it('does not use a contextual price from a different company location', () => {
    const retail = [{ id: 'gid://shopify/ProductVariant/1', sku: 'IK-GW-20-001', price: { amount: '375.00', currencyCode: 'GBP' } }]
    const eligibility = access(contacts())
    const rejected = mapProfessionalPrices({
      eligibility,
      retail,
      contextual: { locationId: 'gid://shopify/CompanyLocation/999', prices: [{ id: 'gid://shopify/ProductVariant/1', sku: 'IK-GW-20-001', price: { amount: '10.00', currencyCode: 'GBP' } }] },
    })
    expect(rejected?.[0]).toMatchObject({ professional: null, trade: false, retail: { amount: '375.00' } })
    const accepted = mapProfessionalPrices({
      eligibility,
      retail,
      contextual: { locationId: location.id, prices: [{ id: 'gid://shopify/ProductVariant/1', sku: 'IK-GW-20-001', price: { amount: '337.50', currencyCode: 'GBP' } }] },
    })
    expect(accepted?.[0]?.professional).toEqual({ amount: '337.50', currencyCode: 'GBP' })
  })

  it('keeps professional requests private and rejects an unapproved basket line', () => {
    expect(classifyCache({ path: '/api/professional-prices', tradePricing: true }).cacheControl).toBe('private, no-store')
    expect(professionalBasketRequest(undefined)).toEqual([
      { sku: 'IK-GW-20-001', quantity: 1 },
      { sku: 'IK-GW-22-001', quantity: 1 },
    ])
    expect(professionalBasketRequest([{ sku: 'IK-GW-20-001', quantity: 2 }])).toEqual([{ sku: 'IK-GW-20-001', quantity: 2 }])
    expect(professionalBasketRequest([{ sku: 'IK-OTHER', quantity: 1, companyLocationId: location.id }])).toBeNull()
    const identity = buyerIdentityFor(access(contacts()), 'server-token')
    expect(identity.companyLocationId).toBe(location.id)
    expect(redact(identity)).toMatchObject({ customerAccessToken: '[redacted]', companyLocationId: '[redacted]' })
    expect(buyerIdentityFor({ eligible: false, reason: 'retail' }, 'server-token').companyLocationId).toBeNull()
  })

  it('does not accept a retail cart when Shopify rejects the customer token', () => {
    const checkoutUrl = 'https://ikona-development.myshopify.com/cart/c/secret-checkout-token'
    const retail = {
      basket: {
        checkoutUrl,
        countryCode: 'GB',
        purchasingLocationId: null,
        subtotal: { amount: '800.0', currencyCode: 'GBP' },
        lines: [
          { sku: 'IK-GW-22-001', quantity: 1, unitPrice: { amount: '425.0', currencyCode: 'GBP' } },
          { sku: 'IK-GW-20-001', quantity: 1, unitPrice: { amount: '375.0', currencyCode: 'GBP' } },
        ],
      },
      userErrors: ['Customer is invalid'],
      approvedLocationId: location.id,
      expected: [
        { sku: 'IK-GW-20-001', quantity: 1, amount: '337.50' },
        { sku: 'IK-GW-22-001', quantity: 1, amount: '382.50' },
      ],
    }
    expect(professionalCheckout(retail)).toBeNull()
    expect(professionalIdentityApplied(retail)).toBe(false)
    const observation = professionalCartObservation({
      ...retail,
      warnings: [{ code: null }],
      secrets: ['customer-access-token'],
    })
    const published = JSON.stringify(observation)
    expect(published).not.toContain(checkoutUrl)
    expect(published).not.toContain('customer-access-token')
    expect(published).not.toContain(location.id)
    expect(observation).toMatchObject({
      userErrors: ['Customer is invalid'],
      countryCode: 'GB',
      purchasingCompanyPresent: false,
      locationMatches: false,
      subtotal: { amount: '800.00', currency: 'GBP' },
    })
  })

  it('returns a checkout URL only when the re-read keeps the location and Shopify professional prices', () => {
    const checkoutUrl = 'https://ikona-development.myshopify.com/cart/c/secret-checkout-token'
    const expected = [
      { sku: 'IK-GW-20-001', quantity: 1, amount: '337.50' },
      { sku: 'IK-GW-22-001', quantity: 1, amount: '382.50' },
    ]
    expect(professionalCheckout({
      basket: {
        checkoutUrl,
        countryCode: 'GB',
        purchasingLocationId: location.id,
        subtotal: { amount: '720.0', currencyCode: 'GBP' },
        lines: [
          { sku: 'IK-GW-20-001', quantity: 1, unitPrice: { amount: '337.5', currencyCode: 'GBP' } },
          { sku: 'IK-GW-22-001', quantity: 1, unitPrice: { amount: '382.50', currencyCode: 'GBP' } },
        ],
      },
      userErrors: [],
      approvedLocationId: location.id,
      expected,
    })).toBe(checkoutUrl)
    expect(professionalCheckout({
      basket: {
        checkoutUrl,
        countryCode: 'GB',
        purchasingLocationId: location.id,
        subtotal: { amount: '800.00', currencyCode: 'GBP' },
        lines: [
          { sku: 'IK-GW-20-001', quantity: 1, unitPrice: { amount: '375.00', currencyCode: 'GBP' } },
          { sku: 'IK-GW-22-001', quantity: 1, unitPrice: { amount: '425.00', currencyCode: 'GBP' } },
        ],
      },
      userErrors: [],
      approvedLocationId: location.id,
      expected,
    })).toBeNull()
    expect(professionalCheckout({
      basket: {
        checkoutUrl,
        countryCode: 'GB',
        purchasingLocationId: 'gid://shopify/CompanyLocation/999',
        subtotal: { amount: '720.00', currencyCode: 'GBP' },
        lines: [
          { sku: 'IK-GW-20-001', quantity: 1, unitPrice: { amount: '337.50', currencyCode: 'GBP' } },
          { sku: 'IK-GW-22-001', quantity: 1, unitPrice: { amount: '382.50', currencyCode: 'GBP' } },
        ],
      },
      userErrors: [],
      approvedLocationId: location.id,
      expected,
    })).toBeNull()
  })
})

const acceptedProfessional: Record<string, Record<string, string>> = {
  GW: { '20': '337.50', '22': '382.50', '24': '427.50' },
  NA: { '20': '148.50', '22': '175.50', '24': '202.50' },
  IT: { '20': '175.50', '22': '202.50', '24': '229.50' },
}

describe('professional catalogue validation', () => {
  const catalogue = JSON.parse(readFileSync(resolve(import.meta.dirname, '../../config/catalogue/products.json'), 'utf8')) as {
    products: { code: string, prices: Record<string, string>, shadesByLength: Record<string, string[]> }[]
  }
  const retail = catalogue.products.flatMap((product, productIndex) => Object.entries(product.shadesByLength).flatMap(([length, shades]) => shades.map((shade, shadeIndex) => ({
    id: `gid://shopify/ProductVariant/${productIndex + 1}${length}${shadeIndex}`,
    sku: `IK-${product.code}-${length}-${shade}`,
    price: { amount: product.prices[length] ?? '', currencyCode: 'GBP' },
  }))))
  const contextual = retail.map(variant => ({
    ...variant,
    price: {
      amount: acceptedProfessional[variant.sku.split('-')[1] ?? '']?.[variant.sku.split('-')[2] ?? ''] ?? '',
      currencyCode: 'GBP',
    },
  }))

  it('accepts all 54 Shopify contextual prices for the approved location only', () => {
    expect(retail).toHaveLength(54)
    expect(new Set(retail.map(variant => variant.sku)).size).toBe(54)
    const eligible = access(contacts())
    const prices = mapProfessionalPrices({
      eligibility: eligible,
      retail,
      contextual: { locationId: location.id, prices: contextual },
    })
    expect(prices).toHaveLength(54)
    expect(prices?.every(price => price.trade && price.professional?.currencyCode === 'GBP')).toBe(true)
    expect(prices?.find(price => price.sku === 'IK-GW-20-001')?.professional?.amount).toBe('337.50')
    expect(prices?.find(price => price.sku === 'IK-NA-22-006')?.professional?.amount).toBe('175.50')
    expect(prices?.find(price => price.sku === 'IK-IT-24-001')?.professional?.amount).toBe('229.50')
    const wrongLocation = mapProfessionalPrices({
      eligibility: eligible,
      retail,
      contextual: { locationId: 'gid://shopify/CompanyLocation/999', prices: contextual },
    })
    expect(wrongLocation?.every(price => price.professional === null && price.trade === false)).toBe(true)
  })

  it('drops professional prices when a later read revokes eligibility', () => {
    const first = mapProfessionalPrices({
      eligibility: access(contacts()),
      retail,
      contextual: { locationId: location.id, prices: contextual },
    })
    expect(first?.[0]?.trade).toBe(true)
    const revoked = access(contacts([]))
    const second = mapProfessionalPrices({
      eligibility: revoked,
      retail,
      contextual: { locationId: location.id, prices: contextual },
    })
    expect(revoked).toEqual({ eligible: false, reason: 'retail' })
    expect(second?.every(price => price.professional === null)).toBe(true)
    expect(buyerIdentityFor(revoked, 'server-token')).toEqual({
      countryCode: 'GB',
      customerAccessToken: null,
      companyLocationId: null,
    })
    expect(professionalCheckout({
      basket: {
        checkoutUrl: 'https://ikona-development.myshopify.com/cart/c/secret-checkout-token',
        countryCode: 'GB',
        purchasingLocationId: location.id,
        subtotal: { amount: '337.50', currencyCode: 'GBP' },
        lines: [{ sku: 'IK-GW-20-001', quantity: 1, unitPrice: { amount: '337.50', currencyCode: 'GBP' } }],
      },
      userErrors: [],
      approvedLocationId: 'revoked',
      expected: [{ sku: 'IK-GW-20-001', quantity: 1, amount: '337.50' }],
    })).toBeNull()
  })
})
