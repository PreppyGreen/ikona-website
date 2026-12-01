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
import { addDevelopmentBasketLines, createDevelopmentBasket } from './basket'
import { queryStorefront } from './storefront'

export interface RetailAddSuccess {
  ok: true
  cartId: string
  confirmation: RetailLineConfirmation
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
  if (variant.quantityAvailable !== null && input.quantity > variant.quantityAvailable) {
    return { ok: false, status: 409, message: 'That quantity is not available.' }
  }
  if (input.env.NUXT_SHOPIFY_LIVE_WRITE !== 'true') {
    return { ok: false, status: 503, message: 'The basket cannot be updated from this shop yet.' }
  }
  const line = { merchandiseId: variant.merchandiseId, quantity: input.quantity }
  try {
    const existing = input.cartId
      ? await addDevelopmentBasketLines(input.env, input.cartId, [line], input.fetchImpl)
      : null
    const outcome = existing?.basket
      ? existing
      : await createDevelopmentBasket(input.env, [line], input.fetchImpl)
    if (!outcome.basket || outcome.userErrors.length > 0 || outcome.basket.unavailable) {
      return { ok: false, status: 409, message: sanitiseShopifyText(outcome.messages[0] || 'The line could not be added to the basket.', []) }
    }
    const added = outcome.basket.lines.some(item => item.merchandiseId === variant.merchandiseId && item.quantity >= input.quantity)
    if (!added) {
      return { ok: false, status: 409, message: 'The line could not be added to the basket.' }
    }
    return {
      ok: true,
      cartId: outcome.basket.id,
      confirmation: {
        productTitle: product.title,
        shade: variant.shadeName,
        length: variant.lengthLabel,
        quantity: input.quantity,
        unitPrice: variant.price,
      },
    }
  }
  catch (error) {
    if (error instanceof BasketStoreError) {
      return { ok: false, status: 503, message: 'The basket cannot be updated from this shop yet.' }
    }
    return { ok: false, status: 503, message: 'The line could not be added to the basket.' }
  }
}
