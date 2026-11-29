import { createHash } from 'node:crypto'
import { DEVELOPMENT_STORE_DOMAIN } from './catalogue-provision.ts'
import { SHOPIFY_API_VERSION } from './version.ts'

export { DEVELOPMENT_STORE_DOMAIN }

export const PROFESSIONAL_READ_SCOPES = ['read_companies', 'read_markets', 'read_products'] as const
export const PROFESSIONAL_WRITE_SCOPES = ['write_companies', 'write_markets', 'write_products'] as const

const APPROVED_COMPANY = 'IKONA Test Salon'
const APPROVED_LOCATION = 'IKONA Test Salon UK'
const APPROVED_MARKET = 'IKONA Professional UK'
const APPROVED_MARKET_HANDLE = 'ikona-professional-uk'
const APPROVED_CATALOGUE = 'IKONA Professional'
const APPROVED_PRICE_LIST = 'IKONA Professional prices'

export class ProfessionalConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ProfessionalConfigError'
  }
}

export class ProfessionalStoreError extends Error {
  constructor() {
    super('Refusing to call Shopify because the store domain is not the IKONA development store.')
    this.name = 'ProfessionalStoreError'
  }
}

export class ProfessionalDiscoveryError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ProfessionalDiscoveryError'
  }
}

export function assertDevelopmentStore(domain: string | null): asserts domain is typeof DEVELOPMENT_STORE_DOMAIN {
  if (domain !== DEVELOPMENT_STORE_DOMAIN) {
    throw new ProfessionalStoreError()
  }
}

export interface LocationAddress {
  address1: string
  city: string
  zip: string
  countryCode: 'GB'
}

export interface ProfessionalConfig {
  companyName: typeof APPROVED_COMPANY
  locationName: typeof APPROVED_LOCATION
  marketName: typeof APPROVED_MARKET
  marketHandle: typeof APPROVED_MARKET_HANDLE
  catalogueTitle: typeof APPROVED_CATALOGUE
  priceListName: typeof APPROVED_PRICE_LIST
  currency: 'GBP'
  adjustmentType: 'PERCENTAGE_DECREASE'
  adjustmentValue: 10
  paymentTerms: 'none'
  checkoutToDraft: false
  expectedProductCount: 3
  expectedVariantCount: 54
  locationAddress: LocationAddress
}

export interface CompanyLocationRecord {
  id: string
  name: string
  buyerExperience: {
    checkoutToDraft: boolean
    paymentTermsName: string | null
  } | null
}

export interface CompanyRecord {
  id: string
  name: string
  locationsTruncated: boolean
  locations: CompanyLocationRecord[]
}

export interface MarketRecord {
  id: string
  name: string
  handle: string
  status: string
  type: string
  conditionTypes: string[]
  companyLocationApplication: string | null
  companyLocationsTruncated: boolean
  companyLocations: { id: string, name: string }[]
  hasRegionsCondition: boolean
  currency: string | null
  localCurrencies: boolean | null
}

export interface PriceListRecord {
  id: string
  name: string
  currency: string
  adjustmentType: string | null
  adjustmentValue: number | null
  fixedPricesCount: number
}

export interface CatalogueRecord {
  id: string
  typename: string
  title: string
  status: string
  publicationId: string | null
  marketIds: string[]
  marketsTruncated: boolean
  companyLocationIds: string[]
  companyLocationsTruncated: boolean
  priceList: PriceListRecord | null
}

export interface RetailVariantRecord {
  sku: string | null
  price: string
}

export interface ProductRecord {
  handle: string
  variantsTruncated: boolean
  variants: RetailVariantRecord[]
}

export interface ProfessionalSnapshot {
  scopes: string[]
  companies: CompanyRecord[] | null
  companiesTruncated: boolean
  markets: MarketRecord[] | null
  marketsTruncated: boolean
  catalogues: CatalogueRecord[] | null
  cataloguesTruncated: boolean
  priceLists: PriceListRecord[] | null
  priceListsTruncated: boolean
  products: ProductRecord[] | null
  productsTruncated: boolean
}

export type ProfessionalOperation =
  | { action: 'create-company', companyName: string, locationName: string, paymentTerms: 'none', checkoutToDraft: false }
  | { action: 'create-location', companyId: string, locationName: string, paymentTerms: 'none', checkoutToDraft: false }
  | { action: 'create-price-list', name: string, currency: 'GBP', adjustmentType: 'PERCENTAGE_DECREASE', adjustmentValue: 10 }
  | { action: 'create-market', name: string, handle: string, locationName: string }
  | { action: 'create-catalogue', title: string, marketName: string, priceListName: string }

export interface ProfessionalPlan {
  storeDomain: typeof DEVELOPMENT_STORE_DOMAIN
  apiVersion: typeof SHOPIFY_API_VERSION
  discoveryComplete: boolean
  noChangesRequired: boolean
  writesRetailPrices: false
  createsPublication: false
  createsCustomer: false
  marketEligibility: {
    condition: 'COMPANY_LOCATION'
    applicationLevel: 'SPECIFIED'
    locationName: string
    regionCondition: false
    allCompanyLocations: false
    futureLocations: false
  }
  catalogueAdjustment: {
    type: 'PERCENTAGE_DECREASE'
    value: 10
    currency: 'GBP'
    fixedPriceOverrides: 0
    separatePublication: false
  }
  productInclusion: {
    actualProducts: number | null
    desiredProducts: 3
    actualVariants: number | null
    desiredVariants: 54
    method: 'pricing-only-catalogue'
  }
  retailPrices: { sku: string, price: string }[]
  grantedScopes: string[]
  discovered: {
    companyId: string | null
    locationId: string | null
    marketId: string | null
    catalogueId: string | null
    priceListId: string | null
    activeMarketCatalogueCount: number | null
    companyNames: string[]
    marketNames: string[]
    catalogueTitles: string[]
    priceListNames: string[]
  }
  operations: ProfessionalOperation[]
  conflicts: string[]
  preserved: string[]
  missingScopes: string[]
  customer: {
    professionalCustomer: 'not-requested'
    detail: string
  }
  hash: string
}

export function companyLocationMarketCondition(locationId: string): { companyLocationIds: [string] } {
  return { companyLocationIds: [locationId] }
}

export function parseProfessionalArgs(argv: string[]): { command: 'plan' | 'apply', confirm: boolean } {
  const command = argv[0]
  if ((command !== 'plan' && command !== 'apply') || argv.slice(1).some(arg => arg !== '--confirm')) {
    throw new ProfessionalConfigError('Use plan or apply --confirm.')
  }
  return { command, confirm: argv.includes('--confirm') }
}

export function readProfessionalConfig(value: unknown): ProfessionalConfig {
  const record = objectValue(value, 'professional pricing config')
  assertExactKeys(record, [
    'companyName', 'locationName', 'marketName', 'marketHandle', 'catalogueTitle', 'priceListName',
    'currency', 'adjustmentType', 'adjustmentValue', 'paymentTerms', 'checkoutToDraft',
    'expectedProductCount', 'expectedVariantCount', 'locationAddress',
  ], 'professional pricing config')
  const address = objectValue(record.locationAddress, 'location address')
  assertExactKeys(address, ['address1', 'city', 'zip', 'countryCode'], 'location address')
  const config = {
    companyName: exact(record.companyName, APPROVED_COMPANY, 'companyName'),
    locationName: exact(record.locationName, APPROVED_LOCATION, 'locationName'),
    marketName: exact(record.marketName, APPROVED_MARKET, 'marketName'),
    marketHandle: exact(record.marketHandle, APPROVED_MARKET_HANDLE, 'marketHandle'),
    catalogueTitle: exact(record.catalogueTitle, APPROVED_CATALOGUE, 'catalogueTitle'),
    priceListName: exact(record.priceListName, APPROVED_PRICE_LIST, 'priceListName'),
    currency: exact(record.currency, 'GBP', 'currency'),
    adjustmentType: exact(record.adjustmentType, 'PERCENTAGE_DECREASE', 'adjustmentType'),
    adjustmentValue: exact(record.adjustmentValue, 10, 'adjustmentValue'),
    paymentTerms: exact(record.paymentTerms, 'none', 'paymentTerms'),
    checkoutToDraft: exact(record.checkoutToDraft, false, 'checkoutToDraft'),
    expectedProductCount: exact(record.expectedProductCount, 3, 'expectedProductCount'),
    expectedVariantCount: exact(record.expectedVariantCount, 54, 'expectedVariantCount'),
    locationAddress: {
      address1: exact(address.address1, 'Development address', 'address1'),
      city: exact(address.city, 'London', 'city'),
      zip: exact(address.zip, 'EC1A 1BB', 'zip'),
      countryCode: exact(address.countryCode, 'GB', 'countryCode'),
    },
  } satisfies ProfessionalConfig
  return config
}

export function parseScopeHandles(value: unknown): string[] {
  const root = objectValue(value, 'scope response')
  const installation = objectValue(root.currentAppInstallation, 'current app installation')
  const scopes = arrayValue(installation.accessScopes, 'access scopes')
  return scopes.map((scope) => {
    const item = objectValue(scope, 'access scope')
    return requiredString(item.handle, 'scope handle')
  }).sort()
}

export function parseCompanyPage(value: unknown): { records: CompanyRecord[], hasNextPage: boolean, endCursor: string | null } {
  return parsePage(value, 'companies', (node) => {
    const locations = connectionValue(node.locations, 'company locations')
    return {
      id: gid(node.id, 'company id'),
      name: requiredString(node.name, 'company name'),
      locationsTruncated: locations.hasNextPage,
      locations: locations.nodes.map((location) => {
        const item = objectValue(location, 'company location')
        return {
          id: gid(item.id, 'company location id'),
          name: requiredString(item.name, 'company location name'),
          buyerExperience: parseBuyerExperience(item.buyerExperienceConfiguration),
        }
      }),
    }
  })
}

export function parseMarketPage(value: unknown): { records: MarketRecord[], hasNextPage: boolean, endCursor: string | null } {
  return parsePage(value, 'markets', (node) => {
    const conditions = objectValue(node.conditions, 'market conditions')
    const companyCondition = conditions.companyLocationsCondition
    let application: string | null = null
    let locationsTruncated = false
    let locations: { id: string, name: string }[] = []
    if (companyCondition !== null && companyCondition !== undefined) {
      const condition = objectValue(companyCondition, 'company location condition')
      const connection = connectionValue(condition.companyLocations, 'market company locations')
      application = requiredString(condition.applicationLevel, 'company location application')
      locationsTruncated = connection.hasNextPage
      locations = connection.nodes.map((location) => {
        const item = objectValue(location, 'market company location')
        return { id: gid(item.id, 'market company location id'), name: requiredString(item.name, 'market company location name') }
      })
    }
    const currencySettings = node.currencySettings
    let currency: string | null = null
    let localCurrencies: boolean | null = null
    if (currencySettings !== null && currencySettings !== undefined) {
      const settings = objectValue(currencySettings, 'currency settings')
      const base = objectValue(settings.baseCurrency, 'base currency')
      currency = requiredString(base.currencyCode, 'currency code')
      localCurrencies = requiredBoolean(settings.localCurrencies, 'local currencies')
    }
    return {
      id: gid(node.id, 'market id'),
      name: requiredString(node.name, 'market name'),
      handle: requiredString(node.handle, 'market handle'),
      status: requiredString(node.status, 'market status'),
      type: requiredString(node.type, 'market type'),
      conditionTypes: stringArray(conditions.conditionTypes, 'condition types'),
      companyLocationApplication: application,
      companyLocationsTruncated: locationsTruncated,
      companyLocations: locations,
      hasRegionsCondition: conditions.regionsCondition !== null && conditions.regionsCondition !== undefined,
      currency,
      localCurrencies,
    }
  })
}

export function parseCataloguePage(value: unknown): { records: CatalogueRecord[], hasNextPage: boolean, endCursor: string | null } {
  return parsePage(value, 'catalogs', (node) => {
    const markets = node.markets === undefined ? null : connectionValue(node.markets, 'catalogue markets')
    const companyLocations = node.companyLocations === undefined ? null : connectionValue(node.companyLocations, 'catalogue company locations')
    return {
      id: gid(node.id, 'catalogue id'),
      typename: requiredString(node.__typename, 'catalogue type'),
      title: requiredString(node.title, 'catalogue title'),
      status: requiredString(node.status, 'catalogue status'),
      publicationId: node.publication === null || node.publication === undefined
        ? null
        : gid(objectValue(node.publication, 'publication').id, 'publication id'),
      marketIds: (markets?.nodes ?? []).map(item => gid(objectValue(item, 'catalogue market').id, 'catalogue market id')),
      marketsTruncated: markets?.hasNextPage ?? false,
      companyLocationIds: (companyLocations?.nodes ?? []).map(item => gid(objectValue(item, 'catalogue company location').id, 'catalogue company location id')),
      companyLocationsTruncated: companyLocations?.hasNextPage ?? false,
      priceList: node.priceList === null || node.priceList === undefined ? null : parsePriceList(objectValue(node.priceList, 'catalogue price list')),
    }
  })
}

export function parsePriceListPage(value: unknown): { records: PriceListRecord[], hasNextPage: boolean, endCursor: string | null } {
  return parsePage(value, 'priceLists', node => parsePriceList(node))
}

export function parseProductPage(value: unknown): { records: ProductRecord[], hasNextPage: boolean, endCursor: string | null } {
  return parsePage(value, 'products', (node) => {
    const variants = connectionValue(node.variants, 'product variants')
    return {
      handle: requiredString(node.handle, 'product handle'),
      variantsTruncated: variants.hasNextPage,
      variants: variants.nodes.map((variant) => {
        const item = objectValue(variant, 'variant')
        return {
          sku: item.sku === null ? null : requiredString(item.sku, 'variant sku'),
          price: money(item.price, 'variant price'),
        }
      }),
    }
  })
}

export function buildProfessionalPlan(input: {
  domain: string | null
  config: ProfessionalConfig
  snapshot: ProfessionalSnapshot
}): ProfessionalPlan {
  assertDevelopmentStore(input.domain)
  const { config, snapshot } = input
  const conflicts: string[] = []
  const preserved = [
    'Retail prices, product IDs, variant IDs, SKUs, stock, and the Headless publication are not written.',
    'No fixed variant price, separate publication, duplicate product, inventory change, discount code, or customer-segment discount is created.',
    'Resources that do not use the approved names are left unchanged.',
  ]
  const missingScopes = [...PROFESSIONAL_READ_SCOPES, ...PROFESSIONAL_WRITE_SCOPES]
    .filter(scope => !snapshot.scopes.includes(scope))
    .sort()
  const discoveryGaps = discoveryConflicts(snapshot)
  conflicts.push(...discoveryGaps)

  const companies = snapshot.companies ?? []
  const namedCompanies = companies.filter(company => company.name === config.companyName)
  const locationOwners = companies.flatMap(company => company.locations
    .filter(location => location.name === config.locationName)
    .map(location => ({ company, location })))
  let company: CompanyRecord | null = null
  let location: CompanyLocationRecord | null = null
  if (namedCompanies.length > 1) {
    conflicts.push(`More than one company is named ${config.companyName}.`)
  }
  else if (namedCompanies.length === 1) {
    company = namedCompanies[0] ?? null
  }
  if (locationOwners.length > 1) {
    conflicts.push(`More than one company location is named ${config.locationName}.`)
  }
  else if (locationOwners.length === 1 && locationOwners[0]?.company.id !== company?.id) {
    conflicts.push(`${config.locationName} belongs to a different company and will not be moved.`)
  }
  else if (locationOwners.length === 1) {
    location = locationOwners[0]?.location ?? null
  }
  if (company?.locationsTruncated) {
    conflicts.push(`Locations for ${config.companyName} were truncated, so the plan cannot confirm the location.`)
  }
  if (location?.buyerExperience === null) {
    conflicts.push(`Payment terms for ${config.locationName} could not be read.`)
  }
  else if (location && location.buyerExperience.paymentTermsName !== null) {
    conflicts.push(`${config.locationName} has payment terms ${location.buyerExperience.paymentTermsName}. They were not changed.`)
  }
  else if (location && location.buyerExperience.checkoutToDraft) {
    conflicts.push(`${config.locationName} checks out to a draft order. That setting was not changed.`)
  }
  else if (location) {
    preserved.push(`${config.locationName} has no payment terms and does not check out to a draft order.`)
  }

  const markets = snapshot.markets ?? []
  const namedMarkets = markets.filter(market => market.name === config.marketName)
  let market: MarketRecord | null = null
  if (namedMarkets.length > 1) {
    conflicts.push(`More than one market is named ${config.marketName}.`)
  }
  else if (namedMarkets.length === 1) {
    market = namedMarkets[0] ?? null
    conflicts.push(...marketConflicts(market, config, location?.id ?? null))
  }
  if (location) {
    for (const candidate of markets) {
      if (candidate.id !== market?.id && candidate.companyLocations.some(item => item.id === location?.id)) {
        conflicts.push(`${candidate.name} already includes ${config.locationName}.`)
      }
    }
  }

  const priceLists = snapshot.priceLists ?? []
  const namedPriceLists = priceLists.filter(list => list.name === config.priceListName)
  let priceList: PriceListRecord | null = null
  if (namedPriceLists.length > 1) {
    conflicts.push(`More than one price list is named ${config.priceListName}.`)
  }
  else if (namedPriceLists.length === 1) {
    priceList = namedPriceLists[0] ?? null
    if (!priceListMatches(priceList, config)) {
      conflicts.push(`${config.priceListName} does not use a GBP 10% decrease with zero fixed prices. It was not changed.`)
    }
  }

  const catalogues = snapshot.catalogues ?? []
  const namedCatalogues = catalogues.filter(catalogue => catalogue.title === config.catalogueTitle)
  let catalogue: CatalogueRecord | null = null
  if (namedCatalogues.length > 1) {
    conflicts.push(`More than one catalogue is named ${config.catalogueTitle}.`)
  }
  else if (namedCatalogues.length === 1) {
    catalogue = namedCatalogues[0] ?? null
    conflicts.push(...catalogueConflicts(catalogue, config, market?.id ?? null, priceList?.id ?? null))
  }
  const activeMarketCatalogues = snapshot.catalogues === null
    ? null
    : catalogues.filter(item => item.typename === 'MarketCatalog' && item.status === 'ACTIVE').length

  const retail = retailPrices(snapshot.products)
  const variants = variantCount(snapshot)
  if (snapshot.products !== null && variants !== null) {
    if (snapshot.products.length !== config.expectedProductCount || variants !== config.expectedVariantCount) {
      conflicts.push(`The store has ${snapshot.products.length} products and ${variants} variants. The approved catalogue has 3 products and 54 variants.`)
    }
    if (retail === null) {
      conflicts.push('A variant has no SKU, so retail price preservation cannot be confirmed.')
    }
  }
  if (!namedCatalogues.length && activeMarketCatalogues !== null && activeMarketCatalogues >= 3) {
    conflicts.push('Three active market catalogues already exist. Another catalogue was not proposed.')
  }

  const discoveryComplete = missingScopes.filter(scope => scope.startsWith('read_')).length === 0 && discoveryGaps.length === 0
  const operations: ProfessionalOperation[] = []
  if (discoveryComplete && conflicts.length === 0) {
    if (!company) {
      operations.push({
        action: 'create-company',
        companyName: config.companyName,
        locationName: config.locationName,
        paymentTerms: 'none',
        checkoutToDraft: false,
      })
    }
    else if (!location) {
      operations.push({
        action: 'create-location',
        companyId: company.id,
        locationName: config.locationName,
        paymentTerms: 'none',
        checkoutToDraft: false,
      })
    }
    if (!priceList) {
      operations.push({
        action: 'create-price-list',
        name: config.priceListName,
        currency: 'GBP',
        adjustmentType: 'PERCENTAGE_DECREASE',
        adjustmentValue: 10,
      })
    }
    if (!market) {
      operations.push({ action: 'create-market', name: config.marketName, handle: config.marketHandle, locationName: config.locationName })
    }
    if (!catalogue) {
      operations.push({
        action: 'create-catalogue',
        title: config.catalogueTitle,
        marketName: config.marketName,
        priceListName: config.priceListName,
      })
    }
  }

  const plan: ProfessionalPlan = {
    storeDomain: DEVELOPMENT_STORE_DOMAIN,
    apiVersion: SHOPIFY_API_VERSION,
    discoveryComplete,
    noChangesRequired: discoveryComplete && conflicts.length === 0 && operations.length === 0 && missingScopes.length === 0,
    grantedScopes: [...snapshot.scopes].sort(),
    writesRetailPrices: false,
    createsPublication: false,
    createsCustomer: false,
    marketEligibility: {
      condition: 'COMPANY_LOCATION',
      applicationLevel: 'SPECIFIED',
      locationName: config.locationName,
      regionCondition: false,
      allCompanyLocations: false,
      futureLocations: false,
    },
    catalogueAdjustment: {
      type: 'PERCENTAGE_DECREASE',
      value: 10,
      currency: 'GBP',
      fixedPriceOverrides: 0,
      separatePublication: false,
    },
    productInclusion: {
      actualProducts: snapshot.products === null || snapshot.productsTruncated ? null : snapshot.products.length,
      desiredProducts: 3,
      actualVariants: variants,
      desiredVariants: 54,
      method: 'pricing-only-catalogue',
    },
    retailPrices: retail ?? [],
    discovered: {
      companyId: company?.id ?? null,
      locationId: location?.id ?? null,
      marketId: market?.id ?? null,
      catalogueId: catalogue?.id ?? null,
      priceListId: priceList?.id ?? null,
      activeMarketCatalogueCount: activeMarketCatalogues,
      companyNames: companies.map(item => item.name).sort(),
      marketNames: markets.map(item => item.name).sort(),
      catalogueTitles: catalogues.map(item => item.title).sort(),
      priceListNames: priceLists.map(item => item.name).sort(),
    },
    operations,
    conflicts,
    preserved,
    missingScopes,
    customer: {
      professionalCustomer: 'not-requested',
      detail: 'No customer is created or associated. A separate professional test email is required before that step. The retail test customer is not modified.',
    },
    hash: '',
  }
  plan.hash = professionalPlanHash(plan)
  return plan
}

export function professionalPlanHash(plan: ProfessionalPlan): string {
  const { hash: _hash, ...content } = plan
  return createHash('sha256').update(JSON.stringify(content)).digest('hex')
}

function discoveryConflicts(snapshot: ProfessionalSnapshot): string[] {
  const conflicts: string[] = []
  if (snapshot.companies === null) conflicts.push('Companies were not read.')
  if (snapshot.markets === null) conflicts.push('Markets were not read.')
  if (snapshot.catalogues === null) conflicts.push('Catalogues were not read.')
  if (snapshot.priceLists === null) conflicts.push('Price lists were not read.')
  if (snapshot.products === null) conflicts.push('Products were not read.')
  if (snapshot.companiesTruncated) conflicts.push('The company list was truncated.')
  if (snapshot.marketsTruncated) conflicts.push('The market list was truncated.')
  if (snapshot.cataloguesTruncated) conflicts.push('The catalogue list was truncated.')
  if (snapshot.priceListsTruncated) conflicts.push('The price list result was truncated.')
  if (snapshot.productsTruncated) conflicts.push('The product list was truncated.')
  if (snapshot.products?.some(product => product.variantsTruncated)) conflicts.push('A product variant list was truncated.')
  if (snapshot.markets?.some(market => market.companyLocationsTruncated)) conflicts.push('A market company-location list was truncated.')
  if (snapshot.catalogues?.some(catalogue => catalogue.marketsTruncated || catalogue.companyLocationsTruncated)) {
    conflicts.push('A catalogue context was truncated.')
  }
  return conflicts
}

function marketConflicts(market: MarketRecord | null, config: ProfessionalConfig, locationId: string | null): string[] {
  if (!market) return []
  const conflicts: string[] = []
  const exactLocations = locationId !== null
    && market.companyLocations.length === 1
    && market.companyLocations[0]?.id === locationId
  if (
    market.handle !== config.marketHandle
    || market.status !== 'ACTIVE'
    || market.conditionTypes.length !== 1
    || market.conditionTypes[0] !== 'COMPANY_LOCATION'
    || market.companyLocationApplication !== 'SPECIFIED'
    || market.hasRegionsCondition
    || market.currency !== 'GBP'
    || market.localCurrencies !== false
    || !exactLocations
  ) {
    conflicts.push(`${config.marketName} does not match the approved location-only GBP market. It was not changed.`)
  }
  return conflicts
}

function catalogueConflicts(
  catalogue: CatalogueRecord | null,
  config: ProfessionalConfig,
  marketId: string | null,
  priceListId: string | null,
): string[] {
  if (!catalogue) return []
  const conflicts: string[] = []
  const exactMarket = marketId !== null && catalogue.marketIds.length === 1 && catalogue.marketIds[0] === marketId
  const exactPriceList = priceListId !== null && catalogue.priceList?.id === priceListId && priceListMatches(catalogue.priceList, config)
  if (
    catalogue.typename !== 'MarketCatalog'
    || catalogue.status !== 'ACTIVE'
    || catalogue.publicationId !== null
    || catalogue.companyLocationIds.length > 0
    || !exactMarket
    || !exactPriceList
  ) {
    conflicts.push(`${config.catalogueTitle} is not an active pricing-only market catalogue with the approved 10% decrease. It was not changed.`)
  }
  return conflicts
}

function priceListMatches(list: PriceListRecord | null, config: ProfessionalConfig): boolean {
  return list !== null
    && list.currency === config.currency
    && list.adjustmentType === config.adjustmentType
    && list.adjustmentValue === config.adjustmentValue
    && list.fixedPricesCount === 0
}

function variantCount(snapshot: ProfessionalSnapshot): number | null {
  if (snapshot.products === null || snapshot.productsTruncated || snapshot.products.some(product => product.variantsTruncated)) {
    return null
  }
  return snapshot.products.reduce((sum, product) => sum + product.variants.length, 0)
}

function retailPrices(products: ProductRecord[] | null): { sku: string, price: string }[] | null {
  if (products === null || products.some(product => product.variantsTruncated)) return null
  const prices: { sku: string, price: string }[] = []
  for (const product of products) {
    for (const variant of product.variants) {
      if (variant.sku === null) return null
      prices.push({ sku: variant.sku, price: variant.price })
    }
  }
  return prices.sort((left, right) => left.sku.localeCompare(right.sku))
}

function parseBuyerExperience(value: unknown): CompanyLocationRecord['buyerExperience'] {
  if (value === null || value === undefined) return null
  const experience = objectValue(value, 'buyer experience')
  const template = experience.paymentTermsTemplate
  return {
    checkoutToDraft: requiredBoolean(experience.checkoutToDraft, 'checkout to draft'),
    paymentTermsName: template === null || template === undefined
      ? null
      : requiredString(objectValue(template, 'payment terms').name, 'payment terms name'),
  }
}

function parsePriceList(node: Record<string, unknown>): PriceListRecord {
  const parent = node.parent
  let adjustmentType: string | null = null
  let adjustmentValue: number | null = null
  if (parent !== null && parent !== undefined) {
    const adjustment = objectValue(objectValue(parent, 'price list parent').adjustment, 'price adjustment')
    adjustmentType = requiredString(adjustment.type, 'adjustment type')
    adjustmentValue = requiredNumber(adjustment.value, 'adjustment value')
  }
  return {
    id: gid(node.id, 'price list id'),
    name: requiredString(node.name, 'price list name'),
    currency: requiredString(node.currency, 'price list currency'),
    adjustmentType,
    adjustmentValue,
    fixedPricesCount: requiredNumber(node.fixedPricesCount, 'fixed price count'),
  }
}

function parsePage<T>(value: unknown, key: string, mapNode: (node: Record<string, unknown>) => T): { records: T[], hasNextPage: boolean, endCursor: string | null } {
  const root = objectValue(value, key)
  const connection = connectionValue(root[key], key)
  return {
    records: connection.nodes.map(node => mapNode(objectValue(node, key))),
    hasNextPage: connection.hasNextPage,
    endCursor: connection.endCursor,
  }
}

function connectionValue(value: unknown, label: string): { nodes: unknown[], hasNextPage: boolean, endCursor: string | null } {
  const connection = objectValue(value, label)
  const pageInfo = objectValue(connection.pageInfo, `${label} page`)
  const endCursor = pageInfo.endCursor
  if (endCursor !== null && typeof endCursor !== 'string') {
    throw new ProfessionalDiscoveryError(`${label} cursor was not readable.`)
  }
  return {
    nodes: arrayValue(connection.nodes, label),
    hasNextPage: requiredBoolean(pageInfo.hasNextPage, `${label} page`),
    endCursor,
  }
}

function objectValue(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ProfessionalDiscoveryError(`${label} was not readable.`)
  }
  return value as Record<string, unknown>
}

function arrayValue(value: unknown, label: string): unknown[] {
  if (!Array.isArray(value)) throw new ProfessionalDiscoveryError(`${label} was not readable.`)
  return value
}

function stringArray(value: unknown, label: string): string[] {
  return arrayValue(value, label).map(item => requiredString(item, label))
}

function requiredString(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.length === 0) throw new ProfessionalDiscoveryError(`${label} was not readable.`)
  return value
}

function requiredBoolean(value: unknown, label: string): boolean {
  if (typeof value !== 'boolean') throw new ProfessionalDiscoveryError(`${label} was not readable.`)
  return value
}

function requiredNumber(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new ProfessionalDiscoveryError(`${label} was not readable.`)
  return value
}

function gid(value: unknown, label: string): string {
  const text = requiredString(value, label)
  if (!text.startsWith('gid://shopify/')) throw new ProfessionalDiscoveryError(`${label} was not a Shopify identifier.`)
  return text
}

function money(value: unknown, label: string): string {
  const text = requiredString(value, label)
  if (!/^\d+\.\d{2}$/.test(text)) throw new ProfessionalDiscoveryError(`${label} was not a decimal amount.`)
  return text
}

function assertExactKeys(value: Record<string, unknown>, keys: string[], label: string): void {
  const actual = Object.keys(value).sort()
  const expected = [...keys].sort()
  if (actual.length !== expected.length || actual.some((key, index) => key !== expected[index])) {
    throw new ProfessionalConfigError(`${label} does not match the approved configuration.`)
  }
}

function exact<T extends string | number | boolean>(value: unknown, expected: T, label: string): T {
  if (value !== expected) throw new ProfessionalConfigError(`${label} does not match the approved configuration.`)
  return expected
}
