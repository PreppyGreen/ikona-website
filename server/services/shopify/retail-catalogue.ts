import { RETAIL_COLLECTION_BY_HANDLE } from '../../../shared/shopify/documents'
import type { ShopifyEnv } from '../../../shared/shopify/config'
import { mapRetailCollection, type RetailCollection, type RetailCollectionQuery } from '../../../shared/shopify/retail-catalogue'
import { queryStorefront } from './storefront'

export async function readRetailCollection(env: ShopifyEnv, handle: string, fetchImpl?: typeof fetch): Promise<RetailCollection | null> {
  const result = await queryStorefront<RetailCollectionQuery>(env, RETAIL_COLLECTION_BY_HANDLE, { handle }, fetchImpl)
  return mapRetailCollection(result.data)
}
