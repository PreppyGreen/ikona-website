import { PRIVATE_CACHE_CONTROL } from '../../shared/cache/policy'
import type { AccountResult } from '../services/shopify/customer-account'
import type { ShopifyEnv } from '../../shared/shopify/config'

export function shopifyEnv(): ShopifyEnv {
  const config = useRuntimeConfig()
  return {
    NUXT_SHOPIFY_STORE_DOMAIN: String(config.shopifyStoreDomain ?? ''),
    NUXT_SHOPIFY_STOREFRONT_PRIVATE_TOKEN: String(config.shopifyStorefrontPrivateToken ?? ''),
    NUXT_SHOPIFY_ADMIN_CLIENT_ID: String(config.shopifyAdminClientId ?? ''),
    NUXT_SHOPIFY_ADMIN_CLIENT_SECRET: String(config.shopifyAdminClientSecret ?? ''),
    NUXT_SHOPIFY_CUSTOMER_CLIENT_ID: String(config.shopifyCustomerClientId ?? ''),
    NUXT_SHOPIFY_SESSION_KEY: String(config.shopifySessionKey ?? ''),
  }
}

export async function applyAccountResult(event: Parameters<typeof setHeader>[0], result: AccountResult): Promise<Record<string, unknown> | undefined> {
  setHeader(event, 'cache-control', PRIVATE_CACHE_CONTROL)
  setHeader(event, 'x-robots-tag', 'noindex, nofollow')
  const secure = String(useRuntimeConfig().public.siteUrl).startsWith('https://')
  for (const cookie of result.cookies) {
    setCookie(event, cookie.name, cookie.value, {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      path: '/',
      maxAge: cookie.maxAge,
    })
  }
  if (result.redirect) {
    await sendRedirect(event, result.redirect, result.status)
    return undefined
  }
  setResponseStatus(event, result.status)
  return result.body
}
