import { BASKET_COOKIE_NAME } from '../../../shared/cache/policy'
import { prepareRetailCheckout } from '../../services/shopify/retail-basket'
import { shopifyEnv } from '../../utils/account-response'
import { presentResult, privateBasket, storeBasketCookie } from '../../utils/basket-response'
import { retailAudienceFor, retailBuyerIp } from '../../utils/retail-request'

export default defineEventHandler(async (event) => {
  privateBasket(event)
  const prepared = await prepareRetailCheckout(shopifyEnv(), getCookie(event, BASKET_COOKIE_NAME) ?? null, undefined, () => retailAudienceFor(event), retailBuyerIp(event))
  if (prepared.result.cartId) {
    storeBasketCookie(event, prepared.result.cartId)
  }
  if (!prepared.url) {
    const body = await presentResult(event, prepared.result)
    throw createError({
      statusCode: 409,
      statusMessage: prepared.result.unavailableMessage ?? 'Checkout could not be opened. Your basket has been kept.',
      data: body,
    })
  }
  return { url: prepared.url }
})
