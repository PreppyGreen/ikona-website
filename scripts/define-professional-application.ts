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

if (!process.argv.includes('--confirm')) {
  fail('Creating the application definition requires --confirm. No Shopify changes were made.')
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
if (clientId === '' || clientSecret === '' || storefrontToken === '') {
  fail('Shopify credentials are not available. No Shopify changes were made.')
}

interface DefinitionNode {
  namespace?: string
  key?: string
  type?: { name?: string }
  access?: { admin?: string | null, storefront?: string | null, customerAccount?: string | null }
}

const readQuery = `
  query ProfessionalApplicationDefinition {
    currentAppInstallation { accessScopes { handle } }
    metafieldDefinitions(first: 50, ownerType: CUSTOMER, namespace: "${PROFESSIONAL_APPLICATION_NAMESPACE}") {
      nodes { namespace key type { name } access { admin storefront customerAccount } }
    }
  }
`

const createQuery = `
  mutation CreateProfessionalApplicationDefinition($definition: MetafieldDefinitionInput!) {
    metafieldDefinitionCreate(definition: $definition) {
      createdDefinition { namespace key type { name } access { admin storefront customerAccount } }
      userErrors { code field message }
    }
  }
`

function approved(node: DefinitionNode | undefined): boolean {
  return Boolean(node)
    && node?.key === PROFESSIONAL_APPLICATION_KEY
    && node.type?.name === PROFESSIONAL_APPLICATION_TYPE
    && node.access?.admin === PROFESSIONAL_APPLICATION_ACCESS.admin
    && node.access.storefront === PROFESSIONAL_APPLICATION_ACCESS.storefront
    && node.access.customerAccount === PROFESSIONAL_APPLICATION_ACCESS.customerAccount
}

async function readDefinition(): Promise<{ scopes: string[], node: DefinitionNode | undefined }> {
  const result = await adminGraphql<{
    currentAppInstallation?: { accessScopes?: { handle?: string }[] }
    metafieldDefinitions?: { nodes?: DefinitionNode[] }
  }>({
    storeDomain: domain!,
    clientId,
    clientSecret,
    query: readQuery,
  })
  const scopes = (result.data.currentAppInstallation?.accessScopes ?? []).map(scope => scope.handle).filter((handle): handle is string => typeof handle === 'string').sort()
  const node = (result.data.metafieldDefinitions?.nodes ?? []).find(item => item.key === PROFESSIONAL_APPLICATION_KEY)
  return { scopes, node }
}

async function storefrontExposure(): Promise<'hidden' | 'empty' | 'blocked' | 'exposed'> {
  try {
    const result = await storefrontRequest<{ customer?: { metafield?: { value?: string | null } | null } | null }>({
      storeDomain: domain!,
      token: storefrontToken,
      query: `query { customer(customerAccessToken: "not-a-token") { metafield(namespace: "${PROFESSIONAL_APPLICATION_NAMESPACE}", key: "${PROFESSIONAL_APPLICATION_KEY}") { value } } }`,
      extraSecrets: secrets,
    })
    return result.data.customer?.metafield?.value ? 'exposed' : 'empty'
  }
  catch (error) {
    if (error instanceof ShopifyRequestError && /metafield|undefinedField|undefined field/i.test(error.message)) {
      return 'hidden'
    }
    return 'blocked'
  }
}

try {
  const before = await readDefinition()
  if (!before.scopes.includes('write_customers')) {
    fail('write_customers is not granted. No Shopify changes were made.')
  }
  if (before.node && !approved(before.node)) {
    fail('An application definition already exists with different access. It was not changed.')
  }
  let created = false
  if (!before.node) {
    const result = await adminGraphql<{
      metafieldDefinitionCreate?: { createdDefinition?: DefinitionNode | null, userErrors?: { code?: string }[] }
    }>({
      storeDomain: domain,
      clientId,
      clientSecret,
      query: createQuery,
      variables: {
        definition: {
          name: 'Professional application',
          namespace: PROFESSIONAL_APPLICATION_NAMESPACE,
          key: PROFESSIONAL_APPLICATION_KEY,
          description: 'Professional access application. The status is assigned by IKONA.',
          type: PROFESSIONAL_APPLICATION_TYPE,
          ownerType: 'CUSTOMER',
          access: PROFESSIONAL_APPLICATION_ACCESS,
        },
      },
    })
    const errors = result.data.metafieldDefinitionCreate?.userErrors ?? []
    if (errors.length > 0 && !errors.every(error => error.code === 'TAKEN')) {
      fail(`The application definition was not created. ${errors.map(error => error.code ?? 'UNKNOWN').join(', ')}`)
    }
    created = errors.length === 0
  }
  const after = await readDefinition()
  if (!approved(after.node)) {
    fail('The application definition does not match the approved access. No customer value was written.')
  }
  const storefront = await storefrontExposure()
  if (storefront === 'exposed') {
    fail('The Storefront API returned an application value. No further customer value was written.')
  }
  process.stdout.write(`${JSON.stringify({
    store: domain,
    changed: created,
    writeCustomers: true,
    customerValueWritten: false,
    storefront: storefront,
    definition: {
      namespace: PROFESSIONAL_APPLICATION_NAMESPACE,
      key: PROFESSIONAL_APPLICATION_KEY,
      type: after.node?.type?.name,
      access: after.node?.access,
    },
  }, null, 2)}\n`)
}
catch (error) {
  if (error instanceof ShopifyRequestError) {
    fail(`The application definition was not confirmed. No customer value was written. ${error.codes.join(', ') || 'REQUEST'}`)
  }
  throw error
}
