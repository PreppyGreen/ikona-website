import { BasketStoreError, type Basket } from '../../../shared/shopify/basket'
import { basketLineKey, checkoutDestination } from '../../../shared/shopify/retail-basket'
import { isBasketLineKey } from '../../../shared/shopify/shopper-basket'
import type { ShopifyEnv } from '../../../shared/shopify/config'
import { ShopifyNotConfiguredError, ShopifyRequestError } from '../../../shared/shopify/errors'
import { readDevelopmentBasket, removeDevelopmentBasketLines, updateDevelopmentBasketLines } from './basket'
import { queueBasket } from './basket-lock'

export class BasketInputError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BasketInputError'
  }
}

export interface RetailBasketResult {
  cartId: string | null
  basket: Basket | null
  expired: boolean
  unavailableMessage: string | null
}

/** A temporary read failure keeps the saved basket. An expired or missing basket can be cleared. */
export function basketResponseDisposition(result: RetailBasketResult): 'keep' | 'clear' | 'publish' {
  if (result.expired || !result.cartId) {
    return 'clear'
  }
  if (!result.basket) {
    return 'keep'
  }
  return 'publish'
}

function customerMessage(error: unknown): string {
  if (error instanceof BasketStoreError) {
    return 'The basket cannot be updated from this shop yet.'
  }
  if (error instanceof ShopifyNotConfiguredError || error instanceof ShopifyRequestError) {
    return 'The basket could not be updated. Your items are still saved.'
  }
  return 'The basket could not be updated. Your items are still saved.'
}

export async function loadRetailBasket(env: ShopifyEnv, cartId: string | null, fetchImpl?: typeof fetch): Promise<RetailBasketResult> {
  if (!cartId) {
    return { cartId: null, basket: null, expired: false, unavailableMessage: null }
  }
  try {
    const outcome = await readDevelopmentBasket(env, cartId, fetchImpl)
    if (!outcome.basket) {
      return { cartId: null, basket: null, expired: true, unavailableMessage: 'Your basket has expired. Please add the items again.' }
    }
    return { cartId, basket: outcome.basket, expired: false, unavailableMessage: null }
  }
  catch (error) {
    if (error instanceof BasketStoreError || error instanceof ShopifyNotConfiguredError) {
      return { cartId: null, basket: null, expired: false, unavailableMessage: customerMessage(error) }
    }
    return { cartId, basket: null, expired: false, unavailableMessage: customerMessage(error) }
  }
}

export async function changeRetailBasketLine(env: ShopifyEnv, cartId: string, lineId: string, quantity: number, fetchImpl?: typeof fetch): Promise<RetailBasketResult> {
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 99) {
    throw new BasketInputError('Choose a quantity from 0 to 99.')
  }
  if (!isBasketLineKey(lineId)) {
    throw new BasketInputError('That basket line could not be found.')
  }
  return queueBasket(cartId, async () => {
    try {
      const current = await readDevelopmentBasket(env, cartId, fetchImpl)
      const match = current.basket?.lines.find(line => basketLineKey(line.id) === lineId)
      if (!current.basket || !match) {
        return { cartId: current.basket ? cartId : null, basket: current.basket, expired: !current.basket, unavailableMessage: current.basket ? 'That basket line could not be found.' : 'Your basket has expired. Please add the items again.' }
      }
      const outcome = quantity === 0
        ? await removeDevelopmentBasketLines(env, cartId, [match.id], fetchImpl)
        : await updateDevelopmentBasketLines(env, cartId, [{ id: match.id, quantity }], fetchImpl)
      if (!outcome.basket) {
        return { cartId: null, basket: null, expired: true, unavailableMessage: 'Your basket has expired. Please add the items again.' }
      }
      const saved = outcome.basket.lines.find(line => line.id === match.id)
      let unavailableMessage: string | null = null
      if (quantity > 0 && saved && saved.quantity < quantity) {
        const packs = saved.quantity === 1 ? '1 pack' : `${saved.quantity} packs`
        unavailableMessage = `Only ${packs} of this shade and length are currently available. We've updated your basket.`
      }
      if (quantity > 0 && !saved) {
        unavailableMessage = 'That item is no longer available. We\'ve updated your basket.'
      }
      return { cartId, basket: outcome.basket, expired: false, unavailableMessage }
    }
    catch (error) {
      if (error instanceof BasketStoreError) {
        return { cartId: null, basket: null, expired: false, unavailableMessage: customerMessage(error) }
      }
      return { cartId, basket: null, expired: false, unavailableMessage: customerMessage(error) }
    }
  })
}

export async function prepareRetailCheckout(env: ShopifyEnv, cartId: string | null, fetchImpl?: typeof fetch): Promise<{ url: string | null, result: RetailBasketResult }> {
  if (!cartId) {
    return { url: null, result: { cartId: null, basket: null, expired: false, unavailableMessage: 'Your basket is empty.' } }
  }
  return queueBasket(cartId, async () => {
    const result = await loadRetailBasket(env, cartId, fetchImpl)
    const destination = result.basket ? checkoutDestination(result.basket.checkoutUrl) : null
    if (!result.basket || result.basket.lines.length === 0) {
      return { url: null, result: { ...result, unavailableMessage: result.unavailableMessage ?? 'Your basket is empty.' } }
    }
    if (result.basket.unavailable || result.basket.lines.some(line => line.availableForSale === false || line.merchandiseId === null)) {
      return { url: null, result: { ...result, unavailableMessage: 'Resolve the items in your basket before checkout.' } }
    }
    if (!destination) {
      return { url: null, result: { ...result, unavailableMessage: 'Checkout could not be opened. Your basket has been kept.' } }
    }
    return { url: destination, result }
  })
}
