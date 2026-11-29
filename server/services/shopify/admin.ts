import { adminGraphql } from '../../../shared/shopify/admin-token'
import { shopifyReadiness, type ShopifyEnv } from '../../../shared/shopify/config'
import { ShopifyNotConfiguredError } from '../../../shared/shopify/errors'

export async function queryAdmin<T>(env: ShopifyEnv, query: string, variables?: Record<string, unknown>, fetchImpl?: typeof fetch) {
  const readiness = shopifyReadiness(env)
  if (!readiness.storeDomain || !readiness.admin) {
    throw new ShopifyNotConfiguredError(readiness.missing)
  }
  return adminGraphql<T>({
    storeDomain: readiness.storeDomain,
    clientId: env.NUXT_SHOPIFY_ADMIN_CLIENT_ID!.trim(),
    clientSecret: env.NUXT_SHOPIFY_ADMIN_CLIENT_SECRET!.trim(),
    query,
    variables,
    fetchImpl,
  })
}
