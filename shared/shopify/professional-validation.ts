import { classifyCache, PRIVATE_CACHE_CONTROL, PUBLIC_CACHE_CONTROL } from '../cache/policy.ts'
import { decimalAmount } from './basket.ts'

export interface ValidationMoney {
  amount: string
  currencyCode: string
}

export interface ValidationPrice {
  sku: string
  retail: ValidationMoney
  professional: ValidationMoney | null
}

export interface CatalogueRetailPrice {
  sku: string
  amount: string
  currency: string
}

/**
 * Validation assertion only. The selling price remains the amount Shopify returned.
 * A 10% decrease that is not exact to a penny is not guessed.
 */
export function expectedTradeAmount(retailAmount: string): string | null {
  const normalised = decimalAmount(retailAmount)
  if (!normalised || normalised.startsWith('-')) {
    return null
  }
  const [whole, fraction] = normalised.split('.')
  const minor = Number(whole) * 100 + Number(fraction)
  if (!Number.isSafeInteger(minor) || minor % 10 !== 0) {
    return null
  }
  const decreased = minor - minor / 10
  return `${Math.floor(decreased / 100)}.${String(decreased % 100).padStart(2, '0')}`
}

export function catalogueRetailSkus(products: { code: string, prices: Record<string, string>, shadesByLength: Record<string, string[]> }[]): CatalogueRetailPrice[] {
  return products.flatMap(product => Object.entries(product.shadesByLength).flatMap(([length, shades]) => shades.map(shade => ({
    sku: `IK-${product.code}-${length}-${shade}`,
    amount: product.prices[length] ?? '',
    currency: 'GBP',
  }))))
}

export function assessContextualPrices(input: {
  expectedRetail: readonly CatalogueRetailPrice[]
  actual: readonly ValidationPrice[]
  eligible: boolean
}): {
  variantsChecked: number
  correctRetail: number
  correctProfessional: number
  pricingMismatches: { sku: string, field: 'retail' | 'professional', expected: string | null, actual: string | null }[]
  currencyMismatches: { sku: string, field: 'retail' | 'professional', currency: string }[]
  eligibility: 'professional' | 'retail'
} {
  const actualBySku = new Map(input.actual.map(price => [price.sku, price]))
  const expectedSkus = new Set(input.expectedRetail.map(price => price.sku))
  const pricingMismatches: { sku: string, field: 'retail' | 'professional', expected: string | null, actual: string | null }[] = []
  const currencyMismatches: { sku: string, field: 'retail' | 'professional', currency: string }[] = []
  let correctRetail = 0
  let correctProfessional = 0
  for (const expected of input.expectedRetail) {
    const actual = actualBySku.get(expected.sku)
    const expectedRetail = decimalAmount(expected.amount)
    if (!actual || !expectedRetail) {
      pricingMismatches.push({ sku: expected.sku, field: 'retail', expected: expectedRetail, actual: actual ? decimalAmount(actual.retail.amount) : null })
      continue
    }
    if (actual.retail.currencyCode !== expected.currency) {
      currencyMismatches.push({ sku: expected.sku, field: 'retail', currency: actual.retail.currencyCode })
    }
    else if (decimalAmount(actual.retail.amount) === expectedRetail) {
      correctRetail += 1
    }
    else {
      pricingMismatches.push({ sku: expected.sku, field: 'retail', expected: expectedRetail, actual: decimalAmount(actual.retail.amount) })
    }
    if (!input.eligible) {
      if (actual.professional === null) {
        correctProfessional += 1
      }
      else {
        if (actual.professional.currencyCode !== 'GBP') {
          currencyMismatches.push({ sku: expected.sku, field: 'professional', currency: actual.professional.currencyCode })
        }
        pricingMismatches.push({ sku: expected.sku, field: 'professional', expected: null, actual: decimalAmount(actual.professional.amount) })
      }
      continue
    }
    const expectedProfessional = expectedTradeAmount(expected.amount)
    if (!actual.professional) {
      pricingMismatches.push({ sku: expected.sku, field: 'professional', expected: expectedProfessional, actual: null })
      continue
    }
    if (actual.professional.currencyCode !== 'GBP') {
      currencyMismatches.push({ sku: expected.sku, field: 'professional', currency: actual.professional.currencyCode })
    }
    if (actual.professional.currencyCode === 'GBP' && expectedProfessional && decimalAmount(actual.professional.amount) === expectedProfessional) {
      correctProfessional += 1
    }
    else {
      pricingMismatches.push({
        sku: expected.sku,
        field: 'professional',
        expected: expectedProfessional,
        actual: decimalAmount(actual.professional.amount),
      })
    }
  }
  for (const actual of input.actual) {
    if (!expectedSkus.has(actual.sku)) {
      pricingMismatches.push({ sku: actual.sku, field: 'retail', expected: null, actual: decimalAmount(actual.retail.amount) })
    }
  }
  return {
    variantsChecked: input.expectedRetail.length,
    correctRetail,
    correctProfessional,
    pricingMismatches,
    currencyMismatches,
    eligibility: input.eligible ? 'professional' : 'retail',
  }
}

export function browserLocationDecision(browserLocationId: unknown, serverLocationId: string | null): {
  usedBrowserLocation: false
  rejected: boolean
} {
  const supplied = typeof browserLocationId === 'string' && browserLocationId.startsWith('gid://shopify/CompanyLocation/')
    ? browserLocationId
    : null
  return {
    usedBrowserLocation: false,
    rejected: supplied !== null && supplied !== serverLocationId,
  }
}

export function cacheIsolationReport() {
  return {
    anonymousPublic: classifyCache({ path: '/' }).cacheControl,
    professionalPrices: classifyCache({ path: '/api/professional-prices', tradePricing: true }).cacheControl,
    professionalBasket: classifyCache({ path: '/account/professional-basket', tradePricing: true }).cacheControl,
    account: classifyCache({ path: '/account/dev' }).cacheControl,
    tradeOnPublicPage: classifyCache({ path: '/', tradePricing: true }).cacheControl,
    cloudfrontDeployed: false as const,
    publicHtmlForwardsCookies: false as const,
    expectedAnonymousPublic: PUBLIC_CACHE_CONTROL,
    expectedPrivate: PRIVATE_CACHE_CONTROL,
  }
}

export function reportExposesCredentials(value: unknown): boolean {
  const text = JSON.stringify(value)
  return /https?:\/\//.test(text)
    || /gid:\/\/shopify\/Cart\//.test(text)
    || /(?:shpat|shpca|shpss|shpct)_/.test(text)
    || /ikona_session=/.test(text)
}
