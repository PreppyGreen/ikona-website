import { adminGraphql } from '../shared/shopify/admin-token.ts'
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
secrets.push(clientId, clientSecret)
if (clientId === '' || clientSecret === '') {
  fail('Admin API client credentials are not available. No Shopify changes were made.')
}

const query = `
  query ProfessionalApplicationPlan {
    currentAppInstallation { accessScopes { handle } }
    metafieldDefinitions(first: 50, ownerType: CUSTOMER, namespace: "${PROFESSIONAL_APPLICATION_NAMESPACE}") {
      nodes { namespace key }
    }
  }
`

try {
  const result = await adminGraphql<{
    currentAppInstallation?: { accessScopes?: { handle?: string }[] }
    metafieldDefinitions?: { nodes?: { namespace?: string, key?: string }[] }
  }>({
    storeDomain: domain,
    clientId,
    clientSecret,
    query,
  })
  const scopes = (result.data.currentAppInstallation?.accessScopes ?? []).map(scope => scope.handle).filter((handle): handle is string => typeof handle === 'string').sort()
  const defined = (result.data.metafieldDefinitions?.nodes ?? []).some(node => node.namespace === PROFESSIONAL_APPLICATION_NAMESPACE && node.key === PROFESSIONAL_APPLICATION_KEY)
  process.stdout.write(`${JSON.stringify({
    store: domain,
    changed: false,
    scopes,
    writeCustomers: scopes.includes('write_customers'),
    definition: {
      namespace: PROFESSIONAL_APPLICATION_NAMESPACE,
      key: PROFESSIONAL_APPLICATION_KEY,
      type: PROFESSIONAL_APPLICATION_TYPE,
      access: PROFESSIONAL_APPLICATION_ACCESS,
      exists: defined,
    },
  }, null, 2)}\n`)
}
catch (error) {
  if (error instanceof ShopifyRequestError) {
    fail(`The application definition was not read and no Shopify changes were made. ${error.codes.join(', ') || 'REQUEST'}`)
  }
  fail('The application definition was not read and no Shopify changes were made.')
}
