import { CART_DELIVERY_CLEAR, CART_RESIDUE } from '../../../shared/shopify/documents'
import {
  addBasketLines,
  assertBasketDevelopmentStore,
  createBasket,
  readBasket,
  removeBasketLines,
  restoreRetailBuyer,
  updateBasketBuyer,
  updateBasketLines,
  type BasketGateway,
  type BasketOutcome,
  type CartBuyerIdentity,
} from '../../../shared/shopify/basket'
import type { ShopifyEnv } from '../../../shared/shopify/config'
import { queryStorefront } from './storefront'

function gateway(env: ShopifyEnv, fetchImpl?: typeof fetch, extraSecrets?: readonly string[], buyerIp?: string | null): BasketGateway {
  assertBasketDevelopmentStore(env.NUXT_SHOPIFY_STORE_DOMAIN)
  return {
    async request<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
      const result = await queryStorefront<T>(env, query, variables, fetchImpl, extraSecrets, buyerIp)
      return result.data
    },
  }
}

export function createDevelopmentBasket(
  env: ShopifyEnv,
  lines: { merchandiseId: string, quantity: number }[],
  fetchImpl?: typeof fetch,
  buyerIdentity?: CartBuyerIdentity,
  extraSecrets?: readonly string[],
  buyerIp?: string | null,
): Promise<BasketOutcome> {
  return createBasket(env.NUXT_SHOPIFY_STORE_DOMAIN ?? '', gateway(env, fetchImpl, extraSecrets, buyerIp), lines, buyerIdentity)
}

export function readDevelopmentBasket(env: ShopifyEnv, cartId: string, fetchImpl?: typeof fetch, extraSecrets?: readonly string[], buyerIp?: string | null): Promise<BasketOutcome> {
  return readBasket(env.NUXT_SHOPIFY_STORE_DOMAIN ?? '', gateway(env, fetchImpl, extraSecrets, buyerIp), cartId)
}

export function addDevelopmentBasketLines(
  env: ShopifyEnv,
  cartId: string,
  lines: { merchandiseId: string, quantity: number }[],
  fetchImpl?: typeof fetch,
  extraSecrets?: readonly string[],
  buyerIp?: string | null,
): Promise<BasketOutcome> {
  return addBasketLines(env.NUXT_SHOPIFY_STORE_DOMAIN ?? '', gateway(env, fetchImpl, extraSecrets, buyerIp), cartId, lines)
}

export function updateDevelopmentBasketLines(env: ShopifyEnv, cartId: string, lines: { id: string, quantity: number }[], fetchImpl?: typeof fetch, buyerIp?: string | null): Promise<BasketOutcome> {
  return updateBasketLines(env.NUXT_SHOPIFY_STORE_DOMAIN ?? '', gateway(env, fetchImpl, undefined, buyerIp), cartId, lines)
}

export function updateDevelopmentBasketBuyer(
  env: ShopifyEnv,
  cartId: string,
  buyerIdentity: { countryCode: 'GB', customerAccessToken: string | null, companyLocationId: string | null },
  fetchImpl?: typeof fetch,
  extraSecrets?: readonly string[],
  buyerIp?: string | null,
): Promise<BasketOutcome> {
  return updateBasketBuyer(env.NUXT_SHOPIFY_STORE_DOMAIN ?? '', gateway(env, fetchImpl, extraSecrets, buyerIp), cartId, buyerIdentity)
}

export function restoreDevelopmentBasket(
  env: ShopifyEnv,
  cartId: string,
  retailBySku: Record<string, string>,
  fetchImpl?: typeof fetch,
  extraSecrets?: readonly string[],
): Promise<BasketOutcome & { invalidated: boolean }> {
  return restoreRetailBuyer(env.NUXT_SHOPIFY_STORE_DOMAIN ?? '', gateway(env, fetchImpl, extraSecrets), cartId, retailBySku)
}

export async function clearDevelopmentBasketDelivery(env: ShopifyEnv, cartId: string, fetchImpl?: typeof fetch): Promise<void> {
  await queryStorefront(env, CART_DELIVERY_CLEAR, { cartId }, fetchImpl)
}

export interface CartResidue {
  email: boolean
  phone: boolean
  company: boolean
  addresses: number
}

export async function readDevelopmentCartResidue(env: ShopifyEnv, cartId: string, fetchImpl?: typeof fetch): Promise<CartResidue | null> {
  const result = await queryStorefront<{
    cart: {
      buyerIdentity: { email: string | null, phone: string | null, purchasingCompany: { location: { id: string } | null } | null } | null
      delivery: { addresses: { id: string }[] } | null
    } | null
  }>(env, CART_RESIDUE, { cartId }, fetchImpl)
  const cart = result.data.cart
  if (!cart) {
    return null
  }
  return {
    email: Boolean(cart.buyerIdentity?.email),
    phone: Boolean(cart.buyerIdentity?.phone),
    company: Boolean(cart.buyerIdentity?.purchasingCompany?.location?.id),
    addresses: cart.delivery?.addresses.length ?? 0,
  }
}

export function removeDevelopmentBasketLines(env: ShopifyEnv, cartId: string, lineIds: string[], fetchImpl?: typeof fetch): Promise<BasketOutcome> {
  return removeBasketLines(env.NUXT_SHOPIFY_STORE_DOMAIN ?? '', gateway(env, fetchImpl), cartId, lineIds)
}
