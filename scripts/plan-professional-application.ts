import { adminGraphql } from '../shared/shopify/admin-token.ts'
import { storefrontRequest } from '../shared/shopify/clients.ts'
import { normaliseStoreDomain } from '../shared/shopify/config.ts'
import { ShopifyRequestError } from '../shared/shopify/errors.ts'
import { assertDevelopmentStore } from '../shared/shopify/professional-provision.ts'
import {
  PROFESSIONAL_APPLICATION_ACCESS,
  PROFESSIONAL_APPLICATION_KEY,
  PROFESSIONAL_APPLICATION_NAMESPACE,
  PROFESSIONAL_APPLICATION_TYPE,
} from '../shared/shopify/professional-application.ts'
import { sanitiseShopifyText } from '../shared/shopify/sanitize.ts'

const secrets: string[] = []

function fail(message: string): never {
  process.stderr.write(`${sanitiseShopifyText(message, secrets)}\n`)
  process.exit(2)
}

const domain = normaliseStoreDomain(process.env.NUXT_SHOPIFY_STORE_DOMAIN)
try {
  assertDevelopmentStore(domain)
}
catch (error) {
  fail(error instanceof Error ? error.message : 'Refusing to call Shopify because the store domain is not the IKONA development store.')
}

const clientId = process.env.NUXT_SHOPIFY_ADMIN_CLIENT_ID?.trim() ?? ''
const clientSecret = process.env.NUXT_SHOPIFY_ADMIN_CLIENT_SECRET?.trim() ?? ''
const storefrontToken = process.env.NUXT_SHOPIFY_STOREFRONT_PRIVATE_TOKEN?.trim() ?? ''
secrets.push(clientId, clientSecret, storefrontToken)
if (clientId === '' || clientSecret === '') {
  fail('Admin API client credentials are not available. No Shopify changes were made.')
}

const query = `
  query ProfessionalApplicationPlan {
    currentAppInstallation { accessScopes { handle } }
    metafieldDefinitions(first: 50, ownerType: CUSTOMER, namespace: "${PROFESSIONAL_APPLICATION_NAMESPACE}") {
      nodes { namespace key type { name } access { admin storefront customerAccount } }
    }
  }
`

try {
  const result = await adminGraphql<{
    currentAppInstallation?: { accessScopes?: { handle?: string }[] }
    metafieldDefinitions?: { nodes?: { namespace?: string, key?: string, type?: { name?: string }, access?: { admin?: string, storefront?: string, customerAccount?: string } }[] }
  }>({
    storeDomain: domain,
    clientId,
    clientSecret,
    query,
  })
  const scopes = (result.data.currentAppInstallation?.accessScopes ?? []).map(scope => scope.handle).filter((handle): handle is string => typeof handle === 'string').sort()
  let storefront: 'hidden' | 'empty' | 'denied' | 'blocked' | 'exposed' | 'not-checked' = 'not-checked'
  let storefrontCodes: string[] = []
  if (storefrontToken !== '') {
    try {
      const probe = await storefrontRequest<{ customer?: { metafield?: { value?: string | null } | null } | null }>({
        storeDomain: domain,
        token: storefrontToken,
        query: `query { customer(customerAccessToken: "not-a-token") { metafield(namespace: "${PROFESSIONAL_APPLICATION_NAMESPACE}", key: "${PROFESSIONAL_APPLICATION_KEY}") { value } } }`,
        extraSecrets: secrets,
      })
      storefront = probe.data.customer?.metafield?.value ? 'exposed' : 'empty'
    }
    catch (error) {
      storefrontCodes = error instanceof ShopifyRequestError ? error.codes : []
      storefront = storefrontCodes.includes('ACCESS_DENIED')
        ? 'denied'
        : error instanceof ShopifyRequestError && /metafield|undefinedField|undefined field|Cannot query field/i.test(error.message)
          ? 'hidden'
          : 'blocked'
    }
  }
  const defined = (result.data.metafieldDefinitions?.nodes ?? []).find(node => node.key === PROFESSIONAL_APPLICATION_KEY)
  process.stdout.write(`${JSON.stringify({
    store: domain,
    changed: false,
    scopes,
    writeCustomers: scopes.includes('write_customers'),
    storefront,
    storefrontCodes,
    definition: {
      namespace: PROFESSIONAL_APPLICATION_NAMESPACE,
      key: PROFESSIONAL_APPLICATION_KEY,
      type: PROFESSIONAL_APPLICATION_TYPE,
      access: PROFESSIONAL_APPLICATION_ACCESS,
      exists: Boolean(defined),
      storedType: defined?.type?.name ?? null,
      storedAccess: defined?.access ?? null,
    },
  }, null, 2)}\n`)
}
catch (error) {
  if (error instanceof ShopifyRequestError) {
    fail(`The application definition was not read and no Shopify changes were made. ${error.codes.join(', ') || 'REQUEST'}`)
  }
  fail('The application definition was not read and no Shopify changes were made.')
}
