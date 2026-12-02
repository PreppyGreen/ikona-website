import { BASKET_COOKIE_NAME } from '../../shared/cache/policy'
import { retailBasketChange } from '../../shared/shopify/retail-identity'
import { BasketInputError, changeRetailBasketLine } from '../services/shopify/retail-basket'
import { shopifyEnv } from '../utils/account-response'
import { presentResult, privateBasket } from '../utils/basket-response'
import { retailAudienceFor, retailBuyerIp } from '../utils/retail-request'

export default defineEventHandler(async (event) => {
  privateBasket(event)
  const cartId = getCookie(event, BASKET_COOKIE_NAME) ?? null
  if (!cartId) {
    throw createError({ statusCode: 409, statusMessage: 'Your basket is empty.' })
  }
  const change = retailBasketChange(await readBody(event).catch(() => undefined))
  try {
    const result = await changeRetailBasketLine(shopifyEnv(), cartId, change.id, change.quantity, undefined, () => retailAudienceFor(event), retailBuyerIp(event))
    if (result.unavailableMessage && !result.basket) {
      throw createError({ statusCode: 503, statusMessage: result.unavailableMessage })
    }
    return presentResult(event, result)
  }
  catch (error) {
    if (error instanceof BasketInputError) {
      throw createError({ statusCode: 409, statusMessage: error.message })
    }
    throw error
  }
})
