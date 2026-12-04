import { BASKET_COOKIE_NAME, PRIVATE_CACHE_CONTROL } from '../../shared/cache/policy'
import { toShopperBasket } from '../../shared/shopify/retail-basket'
import { emptyShopperBasket, type ShopperBasket } from '../../shared/shopify/shopper-basket'
import type { Basket } from '../../shared/shopify/basket'
import { readVerifiedTaxesIncluded } from '../services/shopify/tax'
import { basketResponseDisposition, type RetailBasketResult } from '../services/shopify/retail-basket'
import { accountCookieAttributes, shopifyEnv } from './account-response'

const BASKET_MAX_AGE = 60 * 60 * 24 * 10

export function privateBasket(event: Parameters<typeof setHeader>[0]) {
  setHeader(event, 'cache-control', PRIVATE_CACHE_CONTROL)
  setHeader(event, 'x-robots-tag', 'noindex, nofollow, noarchive')
}

export function storeBasketCookie(event: Parameters<typeof setHeader>[0], cartId: string | null) {
  const attributes = accountCookieAttributes(String(useRuntimeConfig().public.siteUrl))
  if (!cartId) {
    deleteCookie(event, BASKET_COOKIE_NAME, attributes)
    return
  }
  setCookie(event, BASKET_COOKIE_NAME, cartId, { ...attributes, maxAge: BASKET_MAX_AGE })
}

export async function presentBasket(basket: Basket | null, notice: string | null, identityConfirmed = true): Promise<{ basket: ShopperBasket, notice: string | null }> {
  const taxesIncluded = await readVerifiedTaxesIncluded(shopifyEnv()).catch(() => false)
  const view = basket ? toShopperBasket(basket, taxesIncluded, identityConfirmed) : emptyShopperBasket(taxesIncluded)
  if (notice && !view.messages.includes(notice)) {
    view.messages = [notice, ...view.messages]
  }
  return { basket: view, notice }
}

export async function presentResult(event: Parameters<typeof setHeader>[0], result: RetailBasketResult) {
  const disposition = basketResponseDisposition(result)
  if (disposition === 'clear') {
    storeBasketCookie(event, null)
  }
  if (disposition === 'keep') {
    throw createError({
      statusCode: 503,
      statusMessage: result.unavailableMessage ?? 'The basket could not be updated. Your items are still saved.',
    })
  }
  return presentBasket(result.basket, result.unavailableMessage, result.identityConfirmed)
}
