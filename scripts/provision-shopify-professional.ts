import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { adminGraphql } from '../shared/shopify/admin-token.ts'
import { normaliseStoreDomain } from '../shared/shopify/config.ts'
import { ShopifyRequestError } from '../shared/shopify/errors.ts'
import {
  type ProfessionalConfig,
  type ProfessionalOperation,
  type ProfessionalPlan,
  type ProfessionalSnapshot,
  assertDevelopmentStore,
  buildProfessionalPlan,
  companyLocationMarketCondition,
  parseCataloguePage,
  parseCompanyPage,
  parseMarketPage,
  parsePriceListPage,
  parseProductPage,
  parseProfessionalArgs,
  parseScopeHandles,
  readProfessionalConfig,
} from '../shared/shopify/professional-provision.ts'
import { sanitiseShopifyText } from '../shared/shopify/sanitize.ts'

const root = resolve(import.meta.dirname, '..')
const planPath = resolve(root, '.professional/plan.json')
const secrets: string[] = []

function fail(message: string): never {
  process.stderr.write(`${sanitiseShopifyText(message, secrets)}\n`)
  process.exit(2)
}

const args = (() => {
  try {
    return parseProfessionalArgs(process.argv.slice(2))
  }
  catch (error) {
    fail(error instanceof Error ? error.message : 'Professional pricing command was not recognised.')
  }
})()

if (args.command === 'apply' && !args.confirm) {
  fail('Apply requires --confirm and an unchanged plan from shopify:professional:plan. No Shopify changes were made.')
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

const config = readProfessionalConfig(JSON.parse(readFileSync(resolve(root, 'config/professional-pricing.json'), 'utf8')) as unknown)

async function graphql(query: string, variables?: Record<string, unknown>): Promise<unknown> {
  let attempt = 0
  while (true) {
    try {
      const result = await adminGraphql<unknown>({
        storeDomain: domain,
        clientId,
        clientSecret,
        query,
        variables,
      })
      return result.data
    }
    catch (error) {
      if (error instanceof ShopifyRequestError && error.codes.includes('THROTTLED') && attempt < 4) {
        attempt += 1
        await new Promise(resolveDelay => setTimeout(resolveDelay, 1000 * attempt))
        continue
      }
      throw error
    }
  }
}

function denied(error: unknown): boolean {
  return error instanceof ShopifyRequestError && (error.codes.includes('ACCESS_DENIED') || error.status === 401)
}

async function collect<T>(
  query: string,
  read: (value: unknown) => { records: T[], hasNextPage: boolean, endCursor: string | null },
): Promise<{ records: T[], truncated: boolean } | null> {
  try {
    const records: T[] = []
    let cursor: string | null = null
    for (let page = 0; page < 10; page += 1) {
      const parsed = read(await graphql(query, { cursor }))
      records.push(...parsed.records)
      if (!parsed.hasNextPage) return { records, truncated: false }
      if (!parsed.endCursor) return { records, truncated: true }
      cursor = parsed.endCursor
    }
    return { records, truncated: true }
  }
  catch (error) {
    if (denied(error)) return null
    throw error
  }
}

async function readSnapshot(): Promise<ProfessionalSnapshot> {
  const scopes = parseScopeHandles(await graphql(`
    query { currentAppInstallation { accessScopes { handle } } }
  `))
  const [companies, markets, catalogues, priceLists, products] = await Promise.all([
    collect(`
      query Companies($cursor: String) {
        companies(first: 50, after: $cursor) {
          pageInfo { hasNextPage endCursor }
          nodes {
            id name
            locations(first: 20) {
              pageInfo { hasNextPage endCursor }
              nodes {
                id name
                buyerExperienceConfiguration { checkoutToDraft paymentTermsTemplate { id name } }
              }
            }
          }
        }
      }
    `, parseCompanyPage),
    collect(`
      query Markets($cursor: String) {
        markets(first: 50, after: $cursor) {
          pageInfo { hasNextPage endCursor }
          nodes {
            id name handle status type
            currencySettings { baseCurrency { currencyCode } localCurrencies }
            conditions {
              conditionTypes
              companyLocationsCondition {
                applicationLevel
                companyLocations(first: 20) {
                  pageInfo { hasNextPage endCursor }
                  nodes { id name }
                }
              }
              regionsCondition { applicationLevel }
            }
          }
        }
      }
    `, parseMarketPage),
    collect(`
      query Catalogues($cursor: String) {
        catalogs(first: 50, after: $cursor) {
          pageInfo { hasNextPage endCursor }
          nodes {
            __typename id title status
            publication { id }
            priceList { id name currency fixedPricesCount parent { adjustment { type value } } }
            ... on MarketCatalog {
              markets(first: 10) { pageInfo { hasNextPage endCursor } nodes { id } }
            }
            ... on CompanyLocationCatalog {
              companyLocations(first: 10) { pageInfo { hasNextPage endCursor } nodes { id } }
            }
          }
        }
      }
    `, parseCataloguePage),
    collect(`
      query PriceLists($cursor: String) {
        priceLists(first: 50, after: $cursor) {
          pageInfo { hasNextPage endCursor }
          nodes { id name currency fixedPricesCount parent { adjustment { type value } } }
        }
      }
    `, parsePriceListPage),
    collect(`
      query Products($cursor: String) {
        products(first: 50, after: $cursor) {
          pageInfo { hasNextPage endCursor }
          nodes {
            handle
            variants(first: 100) {
              pageInfo { hasNextPage endCursor }
              nodes { sku price }
            }
          }
        }
      }
    `, parseProductPage),
  ])
  return {
    scopes,
    companies: companies?.records ?? null,
    companiesTruncated: companies?.truncated ?? false,
    markets: markets?.records ?? null,
    marketsTruncated: markets?.truncated ?? false,
    catalogues: catalogues?.records ?? null,
    cataloguesTruncated: catalogues?.truncated ?? false,
    priceLists: priceLists?.records ?? null,
    priceListsTruncated: priceLists?.truncated ?? false,
    products: products?.records ?? null,
    productsTruncated: products?.truncated ?? false,
  }
}

function summarise(plan: ProfessionalPlan): string {
  return JSON.stringify({
    storeDomain: plan.storeDomain,
    apiVersion: plan.apiVersion,
    discoveryComplete: plan.discoveryComplete,
    noChangesRequired: plan.noChangesRequired,
    grantedScopes: plan.grantedScopes,
    operations: plan.operations.map(operation => operation.action),
    conflicts: plan.conflicts,
    missingScopes: plan.missingScopes,
    marketEligibility: plan.marketEligibility,
    catalogueAdjustment: plan.catalogueAdjustment,
    productInclusion: plan.productInclusion,
    discovered: plan.discovered,
    customer: plan.customer,
    hash: plan.hash,
  }, null, 2)
}

function writePlan(plan: ProfessionalPlan): void {
  mkdirSync(resolve(root, '.professional'), { recursive: true })
  writeFileSync(planPath, `${JSON.stringify(plan, null, 2)}\n`, { mode: 0o600 })
}

function userErrors(payload: { userErrors?: { message: string }[] }): void {
  const message = (payload.userErrors ?? []).map(error => error.message).filter(Boolean).join('; ')
  if (message) throw new Error(sanitiseShopifyText(message, secrets))
}

async function applyPlan(plan: ProfessionalPlan, approved: ProfessionalConfig): Promise<void> {
  if (!plan.discoveryComplete || plan.conflicts.length > 0) {
    fail('The plan has conflicts or incomplete discovery. No Shopify changes were made.')
  }
  if (plan.missingScopes.length > 0) {
    fail(`Apply is blocked until these scopes are granted: ${plan.missingScopes.join(', ')}. No Shopify changes were made.`)
  }
  const previous = JSON.parse(readFileSync(planPath, 'utf8')) as ProfessionalPlan
  if (previous.hash !== plan.hash) {
    fail('The approved plan no longer matches the development store. Run shopify:professional:plan again. No Shopify changes were made.')
  }
  if (plan.operations.length === 0) {
    process.stdout.write('No Shopify changes were required.\n')
    return
  }
  const state = { ...plan.discovered }
  for (const operation of plan.operations) {
    await execute(operation, approved, state)
    process.stdout.write(`${operation.action}\n`)
  }
}

async function execute(
  operation: ProfessionalOperation,
  approved: ProfessionalConfig,
  state: ProfessionalPlan['discovered'],
): Promise<void> {
  switch (operation.action) {
    case 'create-company':
      await createCompany(approved, state)
      return
    case 'create-location':
      await createLocation(approved, state)
      return
    case 'create-price-list':
      await createPriceList(approved, state)
      return
    case 'create-market':
      await createMarket(approved, state)
      return
    case 'create-catalogue':
      await createCatalogue(approved, state)
      return
  }
}

async function createCompany(approved: ProfessionalConfig, state: ProfessionalPlan['discovered']): Promise<void> {
  const result = await graphql(`
    mutation CompanyCreate($input: CompanyCreateInput!) {
      companyCreate(input: $input) {
        company { id name locations(first: 5) { nodes { id name } } }
        userErrors { field message }
      }
    }
  `, {
    input: {
      company: { name: approved.companyName },
      companyLocation: locationInput(approved),
    },
  }) as { companyCreate: { company: { id: string, locations: { nodes: { id: string, name: string }[] } } | null, userErrors: { message: string }[] } }
  userErrors(result.companyCreate)
  const company = result.companyCreate.company
  const location = company?.locations.nodes.find(item => item.name === approved.locationName)
  if (!company || !location) throw new Error('Company creation did not return the approved location. No further Shopify changes were made.')
  state.companyId = company.id
  state.locationId = location.id
}

async function createLocation(approved: ProfessionalConfig, state: ProfessionalPlan['discovered']): Promise<void> {
  if (!state.companyId) throw new Error('The approved company was not found. No further Shopify changes were made.')
  const result = await graphql(`
    mutation CompanyLocationCreate($companyId: ID!, $input: CompanyLocationInput!) {
      companyLocationCreate(companyId: $companyId, input: $input) {
        companyLocation { id name }
        userErrors { field message }
      }
    }
  `, { companyId: state.companyId, input: locationInput(approved) }) as {
    companyLocationCreate: { companyLocation: { id: string } | null, userErrors: { message: string }[] }
  }
  userErrors(result.companyLocationCreate)
  if (!result.companyLocationCreate.companyLocation) throw new Error('Company location creation did not return a location. No further Shopify changes were made.')
  state.locationId = result.companyLocationCreate.companyLocation.id
}

function locationInput(approved: ProfessionalConfig): Record<string, unknown> {
  return {
    name: approved.locationName,
    billingSameAsShipping: true,
    shippingAddress: approved.locationAddress,
    buyerExperienceConfiguration: { checkoutToDraft: false, editableShippingAddress: true },
  }
}

async function createPriceList(approved: ProfessionalConfig, state: ProfessionalPlan['discovered']): Promise<void> {
  const result = await graphql(`
    mutation PriceListCreate($input: PriceListCreateInput!) {
      priceListCreate(input: $input) {
        priceList { id name }
        userErrors { field message }
      }
    }
  `, {
    input: {
      name: approved.priceListName,
      currency: approved.currency,
      parent: { adjustment: { type: approved.adjustmentType, value: approved.adjustmentValue } },
    },
  }) as { priceListCreate: { priceList: { id: string } | null, userErrors: { message: string }[] } }
  userErrors(result.priceListCreate)
  if (!result.priceListCreate.priceList) throw new Error('Price list creation did not return a price list. No further Shopify changes were made.')
  state.priceListId = result.priceListCreate.priceList.id
}

async function createMarket(approved: ProfessionalConfig, state: ProfessionalPlan['discovered']): Promise<void> {
  if (!state.locationId) throw new Error('The approved company location was not found. No further Shopify changes were made.')
  const result = await graphql(`
    mutation MarketCreate($input: MarketCreateInput!) {
      marketCreate(input: $input) {
        market { id name }
        userErrors { field message code }
      }
    }
  `, {
    input: {
      name: approved.marketName,
      handle: approved.marketHandle,
      status: 'ACTIVE',
      conditions: {
        companyLocationsCondition: companyLocationMarketCondition(state.locationId),
      },
      currencySettings: { baseCurrency: approved.currency, localCurrencies: false },
    },
  }) as { marketCreate: { market: { id: string } | null, userErrors: { message: string }[] } }
  userErrors(result.marketCreate)
  if (!result.marketCreate.market) throw new Error('Market creation did not return a market. No further Shopify changes were made.')
  state.marketId = result.marketCreate.market.id
}

async function createCatalogue(approved: ProfessionalConfig, state: ProfessionalPlan['discovered']): Promise<void> {
  if (!state.marketId || !state.priceListId) throw new Error('The approved market or price list was not found. No further Shopify changes were made.')
  const result = await graphql(`
    mutation CatalogCreate($input: CatalogCreateInput!) {
      catalogCreate(input: $input) {
        catalog { id title }
        userErrors { field message }
      }
    }
  `, {
    input: {
      title: approved.catalogueTitle,
      status: 'ACTIVE',
      context: { marketIds: [state.marketId] },
      priceListId: state.priceListId,
    },
  }) as { catalogCreate: { catalog: { id: string } | null, userErrors: { message: string }[] } }
  userErrors(result.catalogCreate)
  if (!result.catalogCreate.catalog) throw new Error('Catalogue creation did not return a catalogue. No further Shopify changes were made.')
  state.catalogueId = result.catalogCreate.catalog.id
}

async function main(): Promise<void> {
  const snapshot = await readSnapshot()
  const plan = buildProfessionalPlan({ domain, config, snapshot })
  if (args.command === 'plan') {
    writePlan(plan)
    process.stdout.write(`${summarise(plan)}\n`)
    return
  }
  await applyPlan(plan, config)
}

main().catch((error: unknown) => {
  fail(error instanceof Error ? error.message : 'Professional pricing provisioning failed.')
})
