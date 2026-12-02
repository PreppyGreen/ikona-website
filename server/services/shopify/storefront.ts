import { storefrontRequest } from '../../../shared/shopify/clients'
import { shopifyReadiness, type ShopifyEnv } from '../../../shared/shopify/config'
import { ShopifyNotConfiguredError } from '../../../shared/shopify/errors'

export async function queryStorefront<T>(env: ShopifyEnv, query: string, variables?: Record<string, unknown>, fetchImpl?: typeof fetch, extraSecrets?: readonly string[], buyerIp?: string | null) {
  const readiness = shopifyReadiness(env)
  if (!readiness.storeDomain || !readiness.storefront) {
    throw new ShopifyNotConfiguredError(readiness.missing)
  }
  return storefrontRequest<T>({
    storeDomain: readiness.storeDomain,
    token: env.NUXT_SHOPIFY_STOREFRONT_PRIVATE_TOKEN!.trim(),
    query,
    variables,
    extraSecrets,
    buyerIp,
    fetchImpl,
  })
}
