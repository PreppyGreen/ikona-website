import { mapCollection, mapProduct, parseMetafieldIdentifiers, type CatalogueProduct } from './catalogue.ts'
import { mapCartMutation } from './basket.ts'
import { commerceCapabilities } from './capabilities.ts'
import { adminGraphql, getAdminAccessToken } from './admin-token.ts'
import { discoverCustomerGraphql, discoverOpenId, storefrontRequest } from './clients.ts'
import { shopifyReadiness, type ShopifyEnv } from './config.ts'
import { ADMIN_SCOPES, ADMIN_SHOP, CART_CREATE, CART_LINES_REMOVE, CART_LINES_UPDATE, COLLECTION_BY_HANDLE, COMPANY_PROBE, PRODUCT_BY_HANDLE, STOREFRONT_SHOP } from './documents.ts'
import { ShopifyRequestError } from './errors.ts'
import type { AdminScopesQuery, AdminShopQuery, CartMutation, CollectionQuery, CompanyProbeQuery, ProductQuery, StorefrontShopQuery } from './types.ts'
import { SHOPIFY_API_VERSION } from './version.ts'

export type CheckStatus = 'not-run' | 'passed' | 'failed'

export interface ValidationCheck {
  name: string
  status: CheckStatus
  detail: string
}

export interface DevelopmentStoreReport {
  apiVersion: typeof SHOPIFY_API_VERSION
  source: 'not-called' | 'injected-client' | 'development-store'
  complete: false
  credentials: { storefront: boolean, admin: boolean, customer: boolean }
  missing: string[]
  checks: ValidationCheck[]
  capabilities: typeof commerceCapabilities
}

function check(name: string, status: CheckStatus, detail: string): ValidationCheck {
  return { name, status, detail }
}

const REQUIRED_ADMIN_SCOPES = ['read_products', 'read_inventory', 'read_customers', 'read_companies']

function failureKind(error: unknown): 'authentication' | 'permission' | 'request' {
  if (!(error instanceof ShopifyRequestError)) {
    return 'request'
  }
  if (error.status === 401 || error.codes.includes('TOKEN')) {
    return 'authentication'
  }
  if (error.codes.includes('ACCESS_DENIED')) {
    return 'permission'
  }
  return 'request'
}

function failureDetail(error: unknown): string {
  const detail = error instanceof ShopifyRequestError ? error.message : 'Shopify request failed'
  const kind = failureKind(error)
  if (kind === 'authentication' && error instanceof ShopifyRequestError) {
    const code = error.codes.find(item => item !== 'TOKEN')
    const status = error.status > 0 ? ` (HTTP ${error.status}${code ? `, ${code}` : ''})` : ''
    return `Authentication failed. ${detail}${status}`
  }
  if (kind === 'permission') {
    return `Permission denied. ${detail}`
  }
  return detail
}

function assessProduct(product: CatalogueProduct | null): ValidationCheck {
  if (!product) {
    return check('catalogue-product', 'failed', 'Shopify returned no product')
  }
  if (!product.gbp) {
    return check('catalogue-product', 'failed', 'Shopify price currency was not GBP')
  }
  if (product.variants.length === 0 || product.variantsTruncated) {
    return check('catalogue-product', 'failed', 'Variant list was empty or truncated at 100')
  }
  if (product.shadeValues.length === 0 || product.lengthValues.length === 0) {
    return check('catalogue-product', 'failed', 'Colour/shade or length options were not present')
  }
  return check('catalogue-product', 'passed', 'Product, variants, colour/shade, length, and GBP came from Shopify')
}

function assessImagery(product: CatalogueProduct | null): ValidationCheck {
  if (!product || product.images.length === 0) {
    return check('catalogue-imagery', 'not-run', 'Outstanding content: Shopify returned no product imagery. This is not an API failure.')
  }
  return check('catalogue-imagery', 'passed', 'Shopify returned product imagery.')
}

export async function validateDevelopmentStore(env: ShopifyEnv, fetchImpl?: typeof fetch): Promise<DevelopmentStoreReport> {
  const readiness = shopifyReadiness(env)
  const checks: ValidationCheck[] = [
    check('customer-login', 'not-run', 'OAuth, PKCE, callback, refresh, and logout need a browser session on the development store.'),
    check('professional-pricing', 'not-run', 'Retail and professional totals need a Shopify buyer context. A development-store result would still not prove Grow.'),
    check('grow-compatibility', 'not-run', 'No production Grow shop is connected, and a development store cannot prove that subscription.'),
  ]
  const report: DevelopmentStoreReport = {
    apiVersion: SHOPIFY_API_VERSION,
    source: 'not-called',
    complete: false,
    credentials: {
      storefront: readiness.storefront,
      admin: readiness.admin,
      customer: readiness.customer,
    },
    missing: readiness.missing,
    checks,
    capabilities: commerceCapabilities,
  }
  if (!readiness.storeDomain || !readiness.storefront) {
    checks.unshift(check('storefront', 'not-run', 'Storefront credentials are not available.'))
    return report
  }

  const fetchClient = fetchImpl ?? fetch
  report.source = fetchImpl ? 'injected-client' : 'development-store'
  const domain = readiness.storeDomain
  const token = env.NUXT_SHOPIFY_STOREFRONT_PRIVATE_TOKEN!.trim()
  const productHandle = env.NUXT_SHOPIFY_PRODUCT_HANDLE?.trim()
  const collectionHandle = env.NUXT_SHOPIFY_COLLECTION_HANDLE?.trim()
  const identifiers = parseMetafieldIdentifiers(env.NUXT_SHOPIFY_METAFIELD_IDENTIFIERS)

  try {
    const result = await storefrontRequest<StorefrontShopQuery>({
      storeDomain: domain,
      token,
      query: STOREFRONT_SHOP,
      fetchImpl: fetchClient,
    })
    const currency = result.data.shop.paymentSettings.currencyCode
    const country = result.data.localization.country.isoCode
    const marketCurrency = result.data.localization.country.currency.isoCode
    const countries = result.data.localization.availableCountries.map(item => item.isoCode)
    checks.push(check('storefront-authentication', 'passed', 'Storefront API accepted the private token.'))
    checks.push(currency === 'GBP' && country === 'GB' && marketCurrency === 'GBP'
      ? check('store-currency', 'passed', `Storefront currency is GBP for GB. Available countries: ${countries.join(', ') || 'none'}.`)
      : check('store-currency', 'failed', `Storefront answered ${currency} for country ${country} (${marketCurrency}). Available countries: ${countries.join(', ') || 'none'}. This is store configuration, not an authentication failure.`))
  }
  catch (error) {
    checks.push(check('storefront-authentication', 'failed', failureDetail(error)))
    checks.push(check('store-currency', 'not-run', 'Store currency was not read because Storefront authentication failed.'))
  }

  if (!productHandle) {
    checks.push(check('catalogue-product', 'not-run', 'Outstanding configuration: set NUXT_SHOPIFY_PRODUCT_HANDLE. This is not an authentication failure.'))
    checks.push(check('catalogue-metafields', 'not-run', 'Outstanding configuration: a product handle and metafield identifiers are required.'))
  }
  else {
    try {
      const result = await storefrontRequest<ProductQuery>({
        storeDomain: domain,
        token,
        query: PRODUCT_BY_HANDLE,
        variables: { handle: productHandle, identifiers },
        fetchImpl: fetchClient,
      })
      if (result.apiVersion && result.apiVersion !== SHOPIFY_API_VERSION) {
        checks.push(check('catalogue-product', 'failed', `Shopify answered with API version ${result.apiVersion}`))
      }
      else {
        const product = mapProduct(result.data)
        checks.push(assessProduct(product))
        checks.push(assessImagery(product))
        if (identifiers.length === 0) {
          checks.push(check('catalogue-metafields', 'not-run', 'Set NUXT_SHOPIFY_METAFIELD_IDENTIFIERS as namespace.key pairs.'))
        }
        else if ((product?.metafields.length ?? 0) === 0) {
          checks.push(check('catalogue-metafields', 'failed', 'None of the requested metafields were returned'))
        }
        else {
          checks.push(check('catalogue-metafields', 'passed', 'Requested metafields were returned by Shopify'))
        }
      }
    }
    catch (error) {
      checks.push(check('catalogue-product', 'failed', failureDetail(error)))
      checks.push(check('catalogue-metafields', 'failed', failureDetail(error)))
    }
  }

  if (!collectionHandle) {
    checks.push(check('catalogue-collection', 'not-run', 'Outstanding configuration: set NUXT_SHOPIFY_COLLECTION_HANDLE. This is not an authentication failure.'))
  }
  else {
    try {
      const result = await storefrontRequest<CollectionQuery>({
        storeDomain: domain,
        token,
        query: COLLECTION_BY_HANDLE,
        variables: { handle: collectionHandle },
        fetchImpl: fetchClient,
      })
      const collection = mapCollection(result.data)
      checks.push(collection?.gbp
        ? check('catalogue-collection', 'passed', 'Collection and GBP product prices came from Shopify')
        : check('catalogue-collection', 'failed', 'Collection was missing or its prices were not GBP'))
    }
    catch (error) {
      checks.push(check('catalogue-collection', 'failed', failureDetail(error)))
    }
  }

  const variantId = env.NUXT_SHOPIFY_VARIANT_ID?.trim()
  if (env.NUXT_SHOPIFY_LIVE_WRITE !== 'true' || !variantId) {
    checks.push(check('basket', 'not-run', 'Set NUXT_SHOPIFY_LIVE_WRITE=true and NUXT_SHOPIFY_VARIANT_ID to create a development-store basket.'))
  }
  else {
    try {
      const created = await storefrontRequest<{ cartCreate: CartMutation }>({
        storeDomain: domain,
        token,
        query: CART_CREATE,
        variables: { input: { lines: [{ merchandiseId: variantId, quantity: 1 }] } },
        fetchImpl: fetchClient,
      })
      const basket = mapCartMutation(created.data.cartCreate)
      const lineId = basket?.lines[0]?.id
      if (!basket || !lineId || basket.unavailable || !basket.checkoutUrl) {
        checks.push(check('basket', 'failed', basket?.messages[0] || 'Basket or checkout URL was not returned'))
      }
      else {
        const updated = await storefrontRequest<{ cartLinesUpdate: CartMutation }>({
          storeDomain: domain,
          token,
          query: CART_LINES_UPDATE,
          variables: { cartId: basket.id, lines: [{ id: lineId, quantity: 2 }] },
          fetchImpl: fetchClient,
        })
        const removed = await storefrontRequest<{ cartLinesRemove: CartMutation }>({
          storeDomain: domain,
          token,
          query: CART_LINES_REMOVE,
          variables: { cartId: basket.id, lineIds: [lineId] },
          fetchImpl: fetchClient,
        })
        const afterUpdate = mapCartMutation(updated.data.cartLinesUpdate)
        const afterRemove = mapCartMutation(removed.data.cartLinesRemove)
        checks.push(afterUpdate?.total && afterRemove
          ? check('basket', 'passed', 'Create, quantity update, removal, totals, and checkout URL came from Shopify')
          : check('basket', 'failed', 'A basket mutation did not return totals'))
      }
    }
    catch (error) {
      checks.push(check('basket', 'failed', failureDetail(error)))
    }
  }

  if (!readiness.customer) {
    checks.push(check('customer-discovery', 'not-run', 'Customer Account client ID and session key are not available.'))
  }
  else {
    try {
      await discoverOpenId(domain, fetchClient)
      await discoverCustomerGraphql(domain, fetchClient)
      checks.push(check('customer-discovery', 'passed', 'OpenID and Customer Account API discovery accepted the pinned version. Login was not completed.'))
    }
    catch (error) {
      checks.push(check('customer-discovery', 'failed', failureDetail(error)))
    }
  }

  if (!readiness.admin) {
    checks.push(check('admin-authentication', 'not-run', 'Admin API client credentials are not available.'))
    checks.push(check('admin-permissions', 'not-run', 'Admin API scopes were not read because client credentials are not available.'))
    checks.push(check('company-administration', 'not-run', 'Admin API client credentials are not available.'))
    checks.push(check('company-locations', 'not-run', 'Admin API client credentials are not available.'))
  }
  else {
    const adminCredentials = {
      storeDomain: domain,
      clientId: env.NUXT_SHOPIFY_ADMIN_CLIENT_ID!.trim(),
      clientSecret: env.NUXT_SHOPIFY_ADMIN_CLIENT_SECRET!.trim(),
      fetchImpl: fetchClient,
    }
    let adminAuthenticated = false
    try {
      await getAdminAccessToken(adminCredentials)
      adminAuthenticated = true
      checks.push(check('admin-authentication', 'passed', 'Client credentials grant returned an Admin API access token. The token is not included in this report.'))
    }
    catch (error) {
      const sameCredential = adminCredentials.clientId === adminCredentials.clientSecret
      const detail = failureDetail(error)
      checks.push(check('admin-authentication', 'failed', sameCredential
        ? `${detail} NUXT_SHOPIFY_ADMIN_CLIENT_ID and NUXT_SHOPIFY_ADMIN_CLIENT_SECRET are the same value. In the Dev Dashboard, open the app, choose Settings, and copy the Client secret into NUXT_SHOPIFY_ADMIN_CLIENT_SECRET. It is a different value from the Client ID.`
        : detail))
      checks.push(check('admin-permissions', 'not-run', 'Permissions were not read because Admin authentication failed.'))
      checks.push(check('company-administration', 'not-run', 'Companies were not read because Admin authentication failed.'))
      checks.push(check('company-locations', 'not-run', 'Company locations were not read because Admin authentication failed.'))
    }
    if (adminAuthenticated) {
      try {
        const shop = await adminGraphql<AdminShopQuery>({ ...adminCredentials, query: ADMIN_SHOP })
        const currency = shop.data.shop.currencyCode
        checks.push(currency === 'GBP'
          ? check('admin-currency', 'passed', 'Admin API reports the shop currency as GBP.')
          : check('admin-currency', 'failed', `Admin API reports the shop currency as ${currency}. This is store configuration, not an authentication failure.`))
      }
      catch (error) {
        checks.push(check('admin-currency', 'failed', failureDetail(error)))
      }
      try {
        const scopes = await adminGraphql<AdminScopesQuery>({ ...adminCredentials, query: ADMIN_SCOPES })
        const granted = scopes.data.currentAppInstallation.accessScopes.map(item => item.handle).sort()
        const missingScopes = REQUIRED_ADMIN_SCOPES.filter(scope => !granted.includes(scope))
        checks.push(missingScopes.length === 0
          ? check('admin-permissions', 'passed', `Granted scopes: ${granted.join(', ')}.`)
          : check('admin-permissions', 'failed', `Missing scopes: ${missingScopes.join(', ')}. Granted scopes: ${granted.join(', ') || 'none'}.`))
      }
      catch (error) {
        checks.push(check('admin-permissions', 'failed', failureDetail(error)))
      }
      try {
        const result = await adminGraphql<CompanyProbeQuery>({ ...adminCredentials, query: COMPANY_PROBE })
        const companies = result.data.companies.nodes
        const locationCount = companies.reduce((sum, company) => sum + company.locations.nodes.length, 0)
        checks.push(check('company-administration', 'passed', companies.length === 0
          ? 'Companies query succeeded. No company is configured. This does not prove Grow.'
          : `Companies query succeeded. Count ${companies.length}. This does not prove Grow.`))
        checks.push(companies.length === 0
          ? check('company-locations', 'not-run', 'No company is configured, so no company location could be read.')
          : locationCount === 0
            ? check('company-locations', 'not-run', 'Companies exist, but no company location is configured.')
            : check('company-locations', 'passed', `Company locations query succeeded. Count ${locationCount}.`))
      }
      catch (error) {
        checks.push(check('company-administration', 'failed', failureDetail(error)))
        checks.push(check('company-locations', 'failed', failureDetail(error)))
      }
    }
  }

  return report
}
