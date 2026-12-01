import { BASKET_COOKIE_NAME } from '../../../shared/cache/policy'
import { GUEST_AUDIENCE } from '../../../shared/shopify/retail-identity'
import { endCustomerSession } from '../../services/shopify/customer-account'
import { loadRetailBasket } from '../../services/shopify/retail-basket'
import { retireRetailSession } from '../../services/shopify/retail-session'
import { applyAccountResult, shopifyEnv } from '../../utils/account-response'

export default defineEventHandler(async (event) => {
  const session = getCookie(event, 'ikona_session')
  retireRetailSession(session)
  const cartId = getCookie(event, BASKET_COOKIE_NAME)
  if (cartId) {
    await loadRetailBasket(shopifyEnv(), cartId, undefined, async () => GUEST_AUDIENCE).catch(() => undefined)
  }
  const result = await endCustomerSession({
    env: shopifyEnv(),
    siteUrl: String(useRuntimeConfig().public.siteUrl),
    idTokenCookie: getCookie(event, 'ikona_id_token'),
  })
  return applyAccountResult(event, result)
})
