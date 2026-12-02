import { isProductHandle } from '../../../../shared/content/shop'
import { applyProfessionalProductPrices, toPublicRetailProduct } from '../../../../shared/shopify/retail-product'
import { ShopifyNotConfiguredError, ShopifyRequestError } from '../../../../shared/shopify/errors'
import { shopifyEnv } from '../../../utils/account-response'
import { professionalVariantAmounts } from '../../../services/shopify/professional-prices'
import { readRetailProduct } from '../../../services/shopify/retail-product'
import { readVerifiedTaxesIncluded } from '../../../services/shopify/tax'
import { retailAudienceFor } from '../../../utils/retail-request'

export default defineEventHandler(async (event) => {
  const handle = getRouterParam(event, 'handle') ?? ''
  if (!isProductHandle(handle)) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  try {
    const env = shopifyEnv()
    let product = await readRetailProduct(env, handle)
    if (!product) {
      throw createError({ statusCode: 404, statusMessage: 'Not found' })
    }
    const audience = await retailAudienceFor(event)
    if (audience.accessToken && audience.companyLocationId) {
      const amounts = await professionalVariantAmounts({
        env,
        accessToken: audience.accessToken,
        companyLocationId: audience.companyLocationId,
      }).catch(() => null)
      if (amounts) {
        const priced = applyProfessionalProductPrices(product, amounts)
        product = priced.product
        if (priced.applied) {
          event.context.ikonaTradePricing = true
        }
      }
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
