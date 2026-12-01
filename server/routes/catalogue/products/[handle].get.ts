import { isProductHandle } from '../../../../shared/content/shop'
import { toPublicRetailProduct } from '../../../../shared/shopify/retail-product'
import { ShopifyNotConfiguredError, ShopifyRequestError } from '../../../../shared/shopify/errors'
import { shopifyEnv } from '../../../utils/account-response'
import { readRetailProduct } from '../../../services/shopify/retail-product'
import { readVerifiedTaxesIncluded } from '../../../services/shopify/tax'

export default defineEventHandler(async (event) => {
  const handle = getRouterParam(event, 'handle') ?? ''
  if (!isProductHandle(handle)) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  try {
    const env = shopifyEnv()
    const product = await readRetailProduct(env, handle)
    if (!product) {
      throw createError({ statusCode: 404, statusMessage: 'Not found' })
    }
    const published = toPublicRetailProduct(product)
    published.taxesIncluded = await readVerifiedTaxesIncluded(env)
    return published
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
