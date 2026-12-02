import { RETAIL_PRODUCT_BY_HANDLE } from '../../../shared/shopify/documents'
import { sanitiseShopifyText } from '../../../shared/shopify/sanitize'
import { BasketStoreError } from '../../../shared/shopify/basket'
import { ShopifyNotConfiguredError, ShopifyRequestError } from '../../../shared/shopify/errors'
import type { ShopifyEnv } from '../../../shared/shopify/config'
import {
  findRetailVariant,
  mapRetailProductDetail,
  type ResolvedRetailProduct,
  type RetailLineConfirmation,
  type RetailProductQuery,
} from '../../../shared/shopify/retail-product'
import { toShopperBasket } from '../../../shared/shopify/retail-basket'
import { GUEST_AUDIENCE, RETAIL_IDENTITY_PAUSE, retailBuyerIdentity, type RetailAudience } from '../../../shared/shopify/retail-identity'
import { stockAdjustmentMessage, type ShopperBasket } from '../../../shared/shopify/shopper-basket'
import { addDevelopmentBasketLines, createDevelopmentBasket, readDevelopmentBasket } from './basket'
import { queueBasket } from './basket-lock'
import { alignRetailCart, releaseRetailCartBody, settleRetailIdentity } from './retail-basket'
import { queryStorefront } from './storefront'

export interface RetailAddSuccess {
  ok: true
  cartId: string
  confirmation: RetailLineConfirmation
  adjustment: string | null
  basket: ShopperBasket
}

export interface RetailAddFailure {
  ok: false
  status: 404 | 409 | 503
  message: string
}

export async function readRetailProduct(env: ShopifyEnv, handle: string, fetchImpl?: typeof fetch): Promise<ResolvedRetailProduct | null> {
  const result = await queryStorefront<RetailProductQuery>(env, RETAIL_PRODUCT_BY_HANDLE, { handle }, fetchImpl)
  return mapRetailProductDetail(result.data)
}

export async function addRetailProductLine(input: {
  env: ShopifyEnv
  handle: string
  shade: string
  length: string
  quantity: number
  cartId: string | null
  fetchImpl?: typeof fetch
  resolveAudience?: () => Promise<RetailAudience>
  buyerIp?: string | null
}): Promise<RetailAddSuccess | RetailAddFailure> {
  if (!Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > 99) {
    return { ok: false, status: 409, message: 'Choose a quantity from 1 to 99.' }
  }
  let product: ResolvedRetailProduct | null
  try {
    product = await readRetailProduct(input.env, input.handle, input.fetchImpl)
  }
  catch (error) {
    if (error instanceof ShopifyNotConfiguredError || error instanceof ShopifyRequestError) {
      return { ok: false, status: 503, message: 'The product could not be loaded. Nothing was added to the basket.' }
    }
    return { ok: false, status: 503, message: 'The product could not be loaded. Nothing was added to the basket.' }
  }
  if (!product || product.handle !== input.handle) {
    return { ok: false, status: 404, message: 'This product is not available.' }
  }
  if (product.incomplete) {
    return { ok: false, status: 503, message: 'The full variant list was not returned. Nothing was added to the basket.' }
  }
  const variant = findRetailVariant(product, input.shade, input.length)
  if (!variant) {
    return { ok: false, status: 404, message: 'That shade and length are not available.' }
  }
  if (!variant.available || variant.price === null) {
    return { ok: false, status: 409, message: 'This shade and length are currently unavailable.' }
  }
  if (variant.quantityAvailable === 0) {
    return { ok: false, status: 409, message: 'This shade and length are currently unavailable.' }
  }
  const requested = input.quantity
  const available = variant.quantityAvailable
  const limited = available !== null && requested > available
  const submit = limited ? available : requested
  const line = { merchandiseId: variant.merchandiseId, quantity: submit }
  try {
    return await queueBasket(input.cartId ?? 'new-basket', async () => {
      const audience = await (input.resolveAudience ?? (async () => GUEST_AUDIENCE))()
      const secrets = audience.accessToken ? [audience.accessToken] : undefined
      const identity = retailBuyerIdentity(audience.accessToken, audience.companyLocationId ?? null)
      let cartId = input.cartId
      if (cartId && audience.releaseCustomer) {
        const released = await releaseRetailCartBody(input.env, cartId, input.fetchImpl)
        if (!released.identityConfirmed || !released.cartId) {
          return { ok: false as const, status: 409 as const, message: RETAIL_IDENTITY_PAUSE }
        }
        cartId = released.cartId
      }
      const prior = cartId
        ? await readDevelopmentBasket(input.env, cartId, input.fetchImpl, secrets, input.buyerIp).catch(() => null)
        : null
      const before = prior?.basket?.lines.find(item => item.merchandiseId === variant.merchandiseId)?.quantity ?? 0
      if (cartId && prior?.basket) {
        await alignRetailCart(input.env, cartId, audience, input.fetchImpl, input.buyerIp)
      }
      const existing = cartId && prior?.basket
        ? await addDevelopmentBasketLines(input.env, cartId, [line], input.fetchImpl, secrets, input.buyerIp).catch(() => null)
        : null
      const outcome = existing?.basket
        ? existing
        : await createDevelopmentBasket(input.env, [line], input.fetchImpl, audience.signedIn ? identity : undefined, secrets, input.buyerIp)
      if (!outcome.basket) {
        return { ok: false as const, status: 503 as const, message: 'The line could not be added to the basket.' }
      }
      const saved = outcome.basket.lines.find(item => item.merchandiseId === variant.merchandiseId)
      const accepted = saved ? saved.quantity - before : 0
      if (!saved || saved.availableForSale === false || accepted < 1) {
        return { ok: false as const, status: 409 as const, message: sanitiseShopifyText(outcome.messages[0] || 'The line could not be added to the basket.', []) }
      }
      const settled = await settleRetailIdentity(input.env, outcome.basket.id, outcome, audience, input.fetchImpl, input.buyerIp)
      const basket = settled.basket ?? outcome.basket
      const adjustment = accepted < requested || limited ? stockAdjustmentMessage(saved.quantity) : null
      return {
        ok: true as const,
        cartId: basket.id,
        adjustment,
        basket: toShopperBasket(basket, false, settled.confirmed),
        confirmation: {
          productTitle: product.title,
          shade: variant.shadeName,
          length: variant.lengthLabel,
          quantity: saved.quantity,
          unitPrice: variant.price,
        },
      }
    })
  }
  catch (error) {
    if (error instanceof BasketStoreError) {
      return { ok: false, status: 503, message: 'The basket cannot be updated from this shop yet.' }
    }
    return { ok: false, status: 503, message: 'The line could not be added to the basket.' }
  }
}
