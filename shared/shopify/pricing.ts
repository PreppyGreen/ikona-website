import { classifyCache, type CacheDecision } from '../cache/policy.ts'
import type { Money } from './types.ts'

export interface ShopifyContextualPrice {
  amount: Money
  locationId: string
  source: 'shopify'
}

export interface DisplayedPrice {
  amount: Money
  trade: boolean
  reason: 'retail' | 'unauthorised' | 'not-shopify-enforced' | 'shopify-professional'
}

/**
 * Shopify is the only price source. A retail audience never receives a
 * contextual price, and a professional price is used only when Shopify
 * returned it for the approved company location.
 */
export function priceForAudience(input: {
  audience: 'retail' | 'professional'
  approvedLocationId: string | null
  retail: Money
  contextual: ShopifyContextualPrice | null
}): DisplayedPrice {
  if (input.audience === 'retail' || !input.approvedLocationId) {
    return {
      amount: input.retail,
      trade: false,
      reason: input.audience === 'retail' ? 'retail' : 'unauthorised',
    }
  }
  const contextual = input.contextual
  if (!contextual || contextual.source !== 'shopify' || contextual.locationId !== input.approvedLocationId) {
    return { amount: input.retail, trade: false, reason: 'not-shopify-enforced' }
  }
  return { amount: contextual.amount, trade: true, reason: 'shopify-professional' }
}

export function publicationForPrice(path: string, trade: boolean): CacheDecision {
  return classifyCache({ path, tradePricing: trade })
}

export function tradePriceIsIsolated(decision: CacheDecision, trade: boolean): boolean {
  if (!trade) {
    return true
  }
  return decision.scope === 'private' && decision.cacheControl.includes('no-store')
}

export function percentageDifference(retail: Money, actual: Money): number | null {
  const left = Number(retail.amount)
  const right = Number(actual.amount)
  if (!Number.isFinite(left) || !Number.isFinite(right) || left === 0 || retail.currencyCode !== actual.currencyCode) {
    return null
  }
  return Number((((left - right) / left) * 100).toFixed(2))
}
