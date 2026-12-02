import { BASKET_COOKIE_NAME } from '../../shared/cache/policy'
import { loadRetailBasket } from '../services/shopify/retail-basket'
import { shopifyEnv } from '../utils/account-response'
import { presentResult, privateBasket } from '../utils/basket-response'
import { retailAudienceFor, retailBuyerIp } from '../utils/retail-request'

export default defineEventHandler(async (event) => {
  privateBasket(event)
  const result = await loadRetailBasket(shopifyEnv(), getCookie(event, BASKET_COOKIE_NAME) ?? null, undefined, () => retailAudienceFor(event), retailBuyerIp(event))
  return presentResult(event, result)
})
