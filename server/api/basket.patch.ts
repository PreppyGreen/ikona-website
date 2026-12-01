import { BASKET_COOKIE_NAME } from '../../shared/cache/policy'
import { BasketInputError, changeRetailBasketLine } from '../services/shopify/retail-basket'
import { shopifyEnv } from '../utils/account-response'
import { presentResult, privateBasket } from '../utils/basket-response'

export default defineEventHandler(async (event) => {
  privateBasket(event)
  const cartId = getCookie(event, BASKET_COOKIE_NAME) ?? null
  if (!cartId) {
    throw createError({ statusCode: 409, statusMessage: 'Your basket is empty.' })
  }
  const body = await readBody(event).catch(() => undefined)
  const record = body && typeof body === 'object' ? body as { id?: unknown, quantity?: unknown } : {}
  const id = typeof record.id === 'string' ? record.id : ''
  const quantity = typeof record.quantity === 'number' ? record.quantity : Number(record.quantity)
  try {
    const result = await changeRetailBasketLine(shopifyEnv(), cartId, id, quantity)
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
