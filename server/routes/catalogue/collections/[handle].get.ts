import { isCollectionHandle } from '../../../../shared/content/shop'
import { ShopifyNotConfiguredError, ShopifyRequestError } from '../../../../shared/shopify/errors'
import { shopifyEnv } from '../../../utils/account-response'
import { readRetailCollection } from '../../../services/shopify/retail-catalogue'

export default defineEventHandler(async (event) => {
  const handle = getRouterParam(event, 'handle') ?? ''
  if (!isCollectionHandle(handle)) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  try {
    const collection = await readRetailCollection(shopifyEnv(), handle)
    if (!collection) {
      throw createError({ statusCode: 404, statusMessage: 'Not found' })
    }
    return collection
  }
  catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error) {
      throw error
    }
    if (error instanceof ShopifyNotConfiguredError || error instanceof ShopifyRequestError) {
      throw createError({ statusCode: 503, statusMessage: 'Catalogue unavailable' })
    }
    throw createError({ statusCode: 503, statusMessage: 'Catalogue unavailable' })
  }
})
