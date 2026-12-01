import { BASKET_COOKIE_NAME } from '../../../shared/cache/policy'
import { endCustomerSession } from '../../services/shopify/customer-account'
import { releaseRetailCart } from '../../services/shopify/retail-basket'
import { retireRetailSession } from '../../services/shopify/retail-session'
import { applyAccountResult, shopifyEnv } from '../../utils/account-response'
import { storeBasketCookie } from '../../utils/basket-response'

export default defineEventHandler(async (event) => {
  const session = getCookie(event, 'ikona_session')
  const hadCustomer = Boolean(session || getCookie(event, 'ikona_refresh') || getCookie(event, 'ikona_id_token') || getCookie(event, 'ikona_customer'))
  retireRetailSession(session)
  const cartId = getCookie(event, BASKET_COOKIE_NAME)
  if (hadCustomer && cartId) {
    const released = await releaseRetailCart(shopifyEnv(), cartId).catch(() => null)
    if (released?.identityConfirmed && released.cartId && released.cartId !== cartId) {
      storeBasketCookie(event, released.cartId)
    }
  }
  const result = await endCustomerSession({
    env: shopifyEnv(),
    siteUrl: String(useRuntimeConfig().public.siteUrl),
    idTokenCookie: getCookie(event, 'ikona_id_token'),
  })
  return applyAccountResult(event, result)
})
