import { SHOPIFY_API_VERSION } from './version.ts'

const ALLOWED_HOST = /^(?:[a-z0-9][a-z0-9-]*\.)?(?:myshopify\.com|shopify\.com)$/i

export function storefrontEndpoint(storeDomain: string): string {
  return `https://${storeDomain}/api/${SHOPIFY_API_VERSION}/graphql.json`
}

export function adminEndpoint(storeDomain: string): string {
  return `https://${storeDomain}/admin/api/${SHOPIFY_API_VERSION}/graphql.json`
}

export function openIdDiscoveryUrl(storeDomain: string): string {
  return `https://${storeDomain}/.well-known/openid-configuration`
}

export function customerApiDiscoveryUrl(storeDomain: string): string {
  return `https://${storeDomain}/.well-known/customer-account-api`
}

export function isAllowedShopifyUrl(value: string, storeDomain: string): boolean {
  let url: URL
  try {
    url = new URL(value)
  }
  catch {
    return false
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) {
    return false
  }
  const host = url.hostname.toLowerCase()
  return host === storeDomain || ALLOWED_HOST.test(host)
}

export function isPinnedCustomerGraphqlUrl(value: string, storeDomain: string): boolean {
  if (!isAllowedShopifyUrl(value, storeDomain)) {
    return false
  }
  const url = new URL(value)
  const suffix = `/customer/api/${SHOPIFY_API_VERSION}/graphql`
  return url.pathname === suffix || new RegExp(`^/\\d+/account${suffix}$`).test(url.pathname)
}
