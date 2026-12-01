export interface ShopifyEnv {
  NUXT_SHOPIFY_STORE_DOMAIN?: string
  NUXT_SHOPIFY_STOREFRONT_PRIVATE_TOKEN?: string
  NUXT_SHOPIFY_ADMIN_CLIENT_ID?: string
  NUXT_SHOPIFY_ADMIN_CLIENT_SECRET?: string
  NUXT_SHOPIFY_CUSTOMER_CLIENT_ID?: string
  NUXT_SHOPIFY_SESSION_KEY?: string
  NUXT_SHOPIFY_PRODUCT_HANDLE?: string
  NUXT_SHOPIFY_COLLECTION_HANDLE?: string
  NUXT_SHOPIFY_METAFIELD_IDENTIFIERS?: string
  NUXT_SHOPIFY_VARIANT_ID?: string
  NUXT_SHOPIFY_LIVE_WRITE?: string
  /** Exact `true` claims this environment’s Shopify prices include VAT. Admin must agree before the page says so. */
  NUXT_SHOPIFY_TAXES_INCLUDED?: string
}

export interface ShopifySettings {
  storeDomain: string
  storefrontPrivateToken: string
  adminClientId: string
  adminClientSecret: string
  customerClientId: string
  sessionKey: string
}

const STORE_DOMAIN = /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/

export function normaliseStoreDomain(value: string | undefined): string | null {
  const domain = (value ?? '').trim().toLowerCase().replace(/^https:\/\//, '').replace(/\/.*$/, '')
  if (!STORE_DOMAIN.test(domain)) {
    return null
  }
  return domain
}

function present(value: string | undefined): string | null {
  const trimmed = value?.trim() ?? ''
  return trimmed.length > 0 ? trimmed : null
}

export interface ShopifyReadiness {
  storeDomain: string | null
  storefront: boolean
  admin: boolean
  customer: boolean
  missing: string[]
}

export function shopifyReadiness(env: ShopifyEnv): ShopifyReadiness {
  const storeDomain = normaliseStoreDomain(env.NUXT_SHOPIFY_STORE_DOMAIN)
  const storefront = present(env.NUXT_SHOPIFY_STOREFRONT_PRIVATE_TOKEN) !== null
  const admin = present(env.NUXT_SHOPIFY_ADMIN_CLIENT_ID) !== null
    && present(env.NUXT_SHOPIFY_ADMIN_CLIENT_SECRET) !== null
  const customer = present(env.NUXT_SHOPIFY_CUSTOMER_CLIENT_ID) !== null
    && present(env.NUXT_SHOPIFY_SESSION_KEY) !== null
    && (env.NUXT_SHOPIFY_SESSION_KEY?.trim().length ?? 0) >= 32
  const missing: string[] = []
  if (!storeDomain) {
    missing.push('NUXT_SHOPIFY_STORE_DOMAIN')
  }
  if (!storefront) {
    missing.push('NUXT_SHOPIFY_STOREFRONT_PRIVATE_TOKEN')
  }
  if (!present(env.NUXT_SHOPIFY_ADMIN_CLIENT_ID)) {
    missing.push('NUXT_SHOPIFY_ADMIN_CLIENT_ID')
  }
  if (!present(env.NUXT_SHOPIFY_ADMIN_CLIENT_SECRET)) {
    missing.push('NUXT_SHOPIFY_ADMIN_CLIENT_SECRET')
  }
  if (!present(env.NUXT_SHOPIFY_CUSTOMER_CLIENT_ID)) {
    missing.push('NUXT_SHOPIFY_CUSTOMER_CLIENT_ID')
  }
  if ((env.NUXT_SHOPIFY_SESSION_KEY?.trim().length ?? 0) < 32) {
    missing.push('NUXT_SHOPIFY_SESSION_KEY')
  }
  return { storeDomain, storefront, admin, customer, missing }
}

export function readShopifySettings(env: ShopifyEnv): ShopifySettings | null {
  const readiness = shopifyReadiness(env)
  if (!readiness.storeDomain || !readiness.storefront || !readiness.admin || !readiness.customer) {
    return null
  }
  return {
    storeDomain: readiness.storeDomain,
    storefrontPrivateToken: env.NUXT_SHOPIFY_STOREFRONT_PRIVATE_TOKEN!.trim(),
    adminClientId: env.NUXT_SHOPIFY_ADMIN_CLIENT_ID!.trim(),
    adminClientSecret: env.NUXT_SHOPIFY_ADMIN_CLIENT_SECRET!.trim(),
    customerClientId: env.NUXT_SHOPIFY_CUSTOMER_CLIENT_ID!.trim(),
    sessionKey: env.NUXT_SHOPIFY_SESSION_KEY!.trim(),
  }
}
