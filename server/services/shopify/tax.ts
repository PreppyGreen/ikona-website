import { normaliseStoreDomain, type ShopifyEnv } from '../../../shared/shopify/config'
import { verifiedTaxesIncluded, type TaxShop } from '../../../shared/shopify/tax'
import { queryAdmin } from './admin'

const verified = new Map<string, Promise<boolean>>()

export function clearTaxVerificationCache(): void {
  verified.clear()
}

/** One Admin read per store for the life of the process. Later product pages reuse it. */
export function readVerifiedTaxesIncluded(env: ShopifyEnv, fetchImpl?: typeof fetch): Promise<boolean> {
  if (env.NUXT_SHOPIFY_TAXES_INCLUDED !== 'true') {
    return Promise.resolve(false)
  }
  const domain = normaliseStoreDomain(env.NUXT_SHOPIFY_STORE_DOMAIN)
  if (!domain) {
    return Promise.resolve(false)
  }
  const cached = verified.get(domain)
  if (cached) {
    return cached
  }
  const request = queryAdmin<{ shop: TaxShop }>(
    env,
    'query ShopTax { shop { taxesIncluded currencyCode } }',
    undefined,
    fetchImpl,
  ).then(result => verifiedTaxesIncluded('true', result.data.shop)).catch(() => false)
  verified.set(domain, request)
  return request
}
