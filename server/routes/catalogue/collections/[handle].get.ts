import { isCollectionHandle } from '../../../../shared/content/shop'
import { ShopifyNotConfiguredError, ShopifyRequestError } from '../../../../shared/shopify/errors'
import { shopifyEnv } from '../../../utils/account-response'
import { professionalVariantAmounts } from '../../../services/shopify/professional-prices'
import { readRetailCollection } from '../../../services/shopify/retail-catalogue'
import { retailAudienceFor } from '../../../utils/retail-request'

export default defineEventHandler(async (event) => {
  const handle = getRouterParam(event, 'handle') ?? ''
  if (!isCollectionHandle(handle)) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  try {
    const env = shopifyEnv()
    const audience = await retailAudienceFor(event)
    const amounts = audience.accessToken && audience.companyLocationId
      ? await professionalVariantAmounts({
        env,
        accessToken: audience.accessToken,
        companyLocationId: audience.companyLocationId,
      }).catch(() => null)
      : null
    const { collection, professionalPrices } = await readRetailCollection(env, handle, undefined, amounts)
    if (!collection) {
      throw createError({ statusCode: 404, statusMessage: 'Not found' })
    }
    if (professionalPrices) {
      event.context.ikonaTradePricing = true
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
