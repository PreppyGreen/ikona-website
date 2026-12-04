import { BASKET_COOKIE_NAME, PRIVATE_CACHE_CONTROL } from '../../../shared/cache/policy'
import { releaseRetailCart } from '../../services/shopify/retail-basket'
import { shopifyEnv } from '../../utils/account-response'
import { storeBasketCookie } from '../../utils/basket-response'
import { retailAudienceFor } from '../../utils/retail-request'

/** A 200 status for both guests and signed-in customers, so the header check is not a browser error. */
export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', PRIVATE_CACHE_CONTROL)
  setHeader(event, 'x-robots-tag', 'noindex, nofollow, noarchive')
  const audience = await retailAudienceFor(event)
  const cartId = getCookie(event, BASKET_COOKIE_NAME)
  if (audience.releaseCustomer && cartId) {
    const released = await releaseRetailCart(shopifyEnv(), cartId).catch(() => null)
    if (released?.identityConfirmed && released.cartId) {
      storeBasketCookie(event, released.cartId)
    }
  }
  return { signedIn: audience.signedIn }
})