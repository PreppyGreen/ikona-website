import { BASKET_COOKIE_NAME, PRIVATE_CACHE_CONTROL } from '../../../../shared/cache/policy'
import { isProductHandle } from '../../../../shared/content/shop'
import { accountCookieAttributes, shopifyEnv } from '../../../utils/account-response'
import { addRetailProductLine } from '../../../services/shopify/retail-product'
import { readVerifiedTaxesIncluded } from '../../../services/shopify/tax'

const BASKET_MAX_AGE = 60 * 60 * 24 * 10

export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', PRIVATE_CACHE_CONTROL)
  setHeader(event, 'x-robots-tag', 'noindex, nofollow')
  const handle = getRouterParam(event, 'handle') ?? ''
  if (!isProductHandle(handle)) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  const body = await readBody(event).catch(() => undefined)
  const record = body && typeof body === 'object' ? body as { shade?: unknown, length?: unknown, quantity?: unknown } : {}
  const shade = typeof record.shade === 'string' ? record.shade : ''
  const length = typeof record.length === 'string' ? record.length : ''
  const quantity = typeof record.quantity === 'number' ? record.quantity : Number(record.quantity)
  const result = await addRetailProductLine({
    env: shopifyEnv(),
    handle,
    shade,
    length,
    quantity,
    cartId: getCookie(event, BASKET_COOKIE_NAME) ?? null,
  })
  if (!result.ok) {
    throw createError({ statusCode: result.status, statusMessage: result.message })
  }
  setCookie(event, BASKET_COOKIE_NAME, result.cartId, {
    ...accountCookieAttributes(String(useRuntimeConfig().public.siteUrl)),
    maxAge: BASKET_MAX_AGE,
  })
  const taxesIncluded = await readVerifiedTaxesIncluded(shopifyEnv()).catch(() => false)
  if (result.basket.currency === 'GBP') {
    result.basket.taxesIncluded = taxesIncluded
  }
  return {
    ...result.confirmation,
    adjustment: result.adjustment,
    basket: result.basket,
  }
})
