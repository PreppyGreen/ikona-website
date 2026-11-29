import {
  addBasketLines,
  assertBasketDevelopmentStore,
  createBasket,
  readBasket,
  removeBasketLines,
  updateBasketLines,
  type BasketGateway,
  type BasketOutcome,
} from '../../../shared/shopify/basket'
import type { ShopifyEnv } from '../../../shared/shopify/config'
import { queryStorefront } from './storefront'

function gateway(env: ShopifyEnv, fetchImpl?: typeof fetch): BasketGateway {
  assertBasketDevelopmentStore(env.NUXT_SHOPIFY_STORE_DOMAIN)
  return {
    async request<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
      const result = await queryStorefront<T>(env, query, variables, fetchImpl)
      return result.data
    },
  }
}

export function createDevelopmentBasket(env: ShopifyEnv, lines: { merchandiseId: string, quantity: number }[], fetchImpl?: typeof fetch): Promise<BasketOutcome> {
  return createBasket(env.NUXT_SHOPIFY_STORE_DOMAIN ?? '', gateway(env, fetchImpl), lines)
}

export function readDevelopmentBasket(env: ShopifyEnv, cartId: string, fetchImpl?: typeof fetch): Promise<BasketOutcome> {
  return readBasket(env.NUXT_SHOPIFY_STORE_DOMAIN ?? '', gateway(env, fetchImpl), cartId)
}

export function addDevelopmentBasketLines(env: ShopifyEnv, cartId: string, lines: { merchandiseId: string, quantity: number }[], fetchImpl?: typeof fetch): Promise<BasketOutcome> {
  return addBasketLines(env.NUXT_SHOPIFY_STORE_DOMAIN ?? '', gateway(env, fetchImpl), cartId, lines)
}

export function updateDevelopmentBasketLines(env: ShopifyEnv, cartId: string, lines: { id: string, quantity: number }[], fetchImpl?: typeof fetch): Promise<BasketOutcome> {
  return updateBasketLines(env.NUXT_SHOPIFY_STORE_DOMAIN ?? '', gateway(env, fetchImpl), cartId, lines)
}

export function removeDevelopmentBasketLines(env: ShopifyEnv, cartId: string, lineIds: string[], fetchImpl?: typeof fetch): Promise<BasketOutcome> {
  return removeBasketLines(env.NUXT_SHOPIFY_STORE_DOMAIN ?? '', gateway(env, fetchImpl), cartId, lineIds)
}
