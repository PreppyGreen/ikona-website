import { describe, expect, it } from 'vitest'
import { DEVELOPMENT_STORE_DOMAIN } from '../../shared/shopify/catalogue-provision'
import type { ShopifyEnv } from '../../shared/shopify/config'
import { verifiedTaxesIncluded } from '../../shared/shopify/tax'
import { clearTaxVerificationCache, readVerifiedTaxesIncluded } from '../../server/services/shopify/tax'

const env: ShopifyEnv = {
  NUXT_SHOPIFY_STORE_DOMAIN: DEVELOPMENT_STORE_DOMAIN,
  NUXT_SHOPIFY_ADMIN_CLIENT_ID: 'admin-client-id',
  NUXT_SHOPIFY_ADMIN_CLIENT_SECRET: 'admin-client-secret-value',
  NUXT_SHOPIFY_TAXES_INCLUDED: 'true',
}

describe('VAT-inclusive prices', () => {
  it('requires the environment claim and a matching Admin shop', () => {
    expect(verifiedTaxesIncluded('true', { taxesIncluded: true, currencyCode: 'GBP' })).toBe(true)
    expect(verifiedTaxesIncluded('true', { taxesIncluded: false, currencyCode: 'GBP' })).toBe(false)
    expect(verifiedTaxesIncluded('true', { taxesIncluded: true, currencyCode: 'USD' })).toBe(false)
    expect(verifiedTaxesIncluded('', { taxesIncluded: true, currencyCode: 'GBP' })).toBe(false)
    expect(verifiedTaxesIncluded('TRUE', { taxesIncluded: true, currencyCode: 'GBP' })).toBe(false)
    expect(verifiedTaxesIncluded('true', null)).toBe(false)
  })

  it('asks Admin once for a process and withholds the line when the claim is absent', async () => {
    clearTaxVerificationCache()
    let calls = 0
    const fetchImpl = (async () => {
      calls += 1
      throw new Error('offline')
    }) as typeof fetch
    await expect(readVerifiedTaxesIncluded({ ...env, NUXT_SHOPIFY_TAXES_INCLUDED: '' }, fetchImpl)).resolves.toBe(false)
    expect(calls).toBe(0)
    await expect(readVerifiedTaxesIncluded(env, fetchImpl)).resolves.toBe(false)
    const firstAttempt = calls
    expect(firstAttempt).toBeGreaterThan(0)
    await expect(readVerifiedTaxesIncluded(env, fetchImpl)).resolves.toBe(false)
    expect(calls).toBe(firstAttempt)
    clearTaxVerificationCache()
  })
})