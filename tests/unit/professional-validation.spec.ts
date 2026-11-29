import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PRIVATE_CACHE_CONTROL, PUBLIC_CACHE_CONTROL } from '../../shared/cache/policy'
import {
  assessContextualPrices,
  browserLocationDecision,
  cacheIsolationReport,
  catalogueRetailSkus,
  expectedTradeAmount,
  reportExposesCredentials,
} from '../../shared/shopify/professional-validation'

const catalogue = JSON.parse(readFileSync(resolve(import.meta.dirname, '../../config/catalogue/products.json'), 'utf8')) as {
  products: { code: string, prices: Record<string, string>, shadesByLength: Record<string, string[]> }[]
}

describe('professional validation report', () => {
  const expectedRetail = catalogueRetailSkus(catalogue.products)
  const professional = expectedRetail.map(price => ({
    sku: price.sku,
    retail: { amount: price.amount, currencyCode: 'GBP' },
    professional: { amount: expectedTradeAmount(price.amount) ?? '', currencyCode: 'GBP' },
  }))

  it('checks all 54 catalogue variants against Shopify amounts and a validation-only 10% assertion', () => {
    expect(expectedRetail).toHaveLength(54)
    expect(expectedTradeAmount('375.00')).toBe('337.50')
    expect(expectedTradeAmount('165.00')).toBe('148.50')
    expect(expectedTradeAmount('255.00')).toBe('229.50')
    expect(expectedTradeAmount('10.01')).toBeNull()
    const report = assessContextualPrices({ expectedRetail, actual: professional, eligible: true })
    expect(report).toMatchObject({
      variantsChecked: 54,
      correctRetail: 54,
      correctProfessional: 54,
      pricingMismatches: [],
      currencyMismatches: [],
      eligibility: 'professional',
    })
    const mismatch = assessContextualPrices({
      expectedRetail: expectedRetail.slice(0, 1),
      actual: [{ sku: 'IK-GW-20-001', retail: { amount: '375.00', currencyCode: 'GBP' }, professional: { amount: '300.00', currencyCode: 'USD' } }],
      eligible: true,
    })
    expect(mismatch.correctProfessional).toBe(0)
    expect(mismatch.pricingMismatches).toEqual([{ sku: 'IK-GW-20-001', field: 'professional', expected: '337.50', actual: '300.00' }])
    expect(mismatch.currencyMismatches).toEqual([{ sku: 'IK-GW-20-001', field: 'professional', currency: 'USD' }])
  })

  it('treats a retail customer as correct only when Shopify returns no professional price', () => {
    const retail = professional.map(price => ({ ...price, professional: null }))
    const report = assessContextualPrices({ expectedRetail, actual: retail, eligible: false })
    expect(report.correctRetail).toBe(54)
    expect(report.correctProfessional).toBe(54)
    expect(report.eligibility).toBe('retail')
    const leaked = assessContextualPrices({
      expectedRetail: expectedRetail.slice(0, 1),
      actual: [professional[0]!],
      eligible: false,
    })
    expect(leaked.correctProfessional).toBe(0)
    expect(leaked.pricingMismatches[0]?.actual).toBe('337.50')
  })

  it('rejects a browser company location and keeps cache audiences apart', () => {
    const location = 'gid://shopify/CompanyLocation/45099090250'
    expect(browserLocationDecision('gid://shopify/CompanyLocation/1', location)).toEqual({ usedBrowserLocation: false, rejected: true })
    expect(browserLocationDecision(location, location).usedBrowserLocation).toBe(false)
    const cache = cacheIsolationReport()
    expect(cache.anonymousPublic).toBe(PUBLIC_CACHE_CONTROL)
    expect(cache.professionalPrices).toBe(PRIVATE_CACHE_CONTROL)
    expect(cache.professionalBasket).toBe(PRIVATE_CACHE_CONTROL)
    expect(cache.tradeOnPublicPage).toBe(PRIVATE_CACHE_CONTROL)
    expect(cache.cloudfrontDeployed).toBe(false)
    expect(cache.publicHtmlForwardsCookies).toBe(false)
    const report = { checkoutUrlReturned: false, basketQuantity: 'passed' }
    expect(reportExposesCredentials(report)).toBe(false)
    expect(reportExposesCredentials({ checkoutUrl: 'https://ikona-development.myshopify.com/cart/c/secret' })).toBe(true)
    expect(reportExposesCredentials({ cartId: 'gid://shopify/Cart/secret' })).toBe(true)
  })
})
