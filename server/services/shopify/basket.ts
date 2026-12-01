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

function gateway(env: ShopifyEnv, fetchImpl?: typeof fetch, extraSecrets?: readonly string[]): BasketGateway {
  assertBasketDevelopmentStore(env.NUXT_SHOPIFY_STORE_DOMAIN)
  return {
    async request<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
      const result = await queryStorefront<T>(env, query, variables, fetchImpl, extraSecrets)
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
): Promise<BasketOutcome> {
  return createBasket(env.NUXT_SHOPIFY_STORE_DOMAIN ?? '', gateway(env, fetchImpl, extraSecrets), lines, buyerIdentity)
}

export function readDevelopmentBasket(env: ShopifyEnv, cartId: string, fetchImpl?: typeof fetch, extraSecrets?: readonly string[]): Promise<BasketOutcome> {
  return readBasket(env.NUXT_SHOPIFY_STORE_DOMAIN ?? '', gateway(env, fetchImpl, extraSecrets), cartId)
}

export function addDevelopmentBasketLines(
  env: ShopifyEnv,
  cartId: string,
  lines: { merchandiseId: string, quantity: number }[],
  fetchImpl?: typeof fetch,
  extraSecrets?: readonly string[],
): Promise<BasketOutcome> {
  return addBasketLines(env.NUXT_SHOPIFY_STORE_DOMAIN ?? '', gateway(env, fetchImpl, extraSecrets), cartId, lines)
}

export function updateDevelopmentBasketLines(env: ShopifyEnv, cartId: string, lines: { id: string, quantity: number }[], fetchImpl?: typeof fetch): Promise<BasketOutcome> {
  return updateBasketLines(env.NUXT_SHOPIFY_STORE_DOMAIN ?? '', gateway(env, fetchImpl), cartId, lines)
}

export function updateDevelopmentBasketBuyer(
  env: ShopifyEnv,
  cartId: string,
  buyerIdentity: { countryCode: 'GB', customerAccessToken: string | null, companyLocationId: string | null },
  fetchImpl?: typeof fetch,
  extraSecrets?: readonly string[],
): Promise<BasketOutcome> {
  return updateBasketBuyer(env.NUXT_SHOPIFY_STORE_DOMAIN ?? '', gateway(env, fetchImpl, extraSecrets), cartId, buyerIdentity)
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

export function removeDevelopmentBasketLines(env: ShopifyEnv, cartId: string, lineIds: string[], fetchImpl?: typeof fetch): Promise<BasketOutcome> {
  return removeBasketLines(env.NUXT_SHOPIFY_STORE_DOMAIN ?? '', gateway(env, fetchImpl), cartId, lineIds)
}
