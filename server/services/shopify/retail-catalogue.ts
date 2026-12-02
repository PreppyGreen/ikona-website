import { RETAIL_COLLECTION_BY_HANDLE } from '../../../shared/shopify/documents'
import type { ShopifyEnv } from '../../../shared/shopify/config'
import { applyProfessionalCollectionPrices, mapRetailCollection, type RetailCollection, type RetailCollectionQuery } from '../../../shared/shopify/retail-catalogue'
import { queryStorefront } from './storefront'

export async function readRetailCollection(env: ShopifyEnv, handle: string, fetchImpl?: typeof fetch, professionalAmounts?: ReadonlyMap<string, string> | null): Promise<{ collection: RetailCollection | null, professionalPrices: boolean }> {
  const result = await queryStorefront<RetailCollectionQuery>(env, RETAIL_COLLECTION_BY_HANDLE, { handle }, fetchImpl)
  const priced = professionalAmounts ? applyProfessionalCollectionPrices(result.data, professionalAmounts) : { data: result.data, applied: false }
  return { collection: mapRetailCollection(priced.data), professionalPrices: priced.applied }
}
