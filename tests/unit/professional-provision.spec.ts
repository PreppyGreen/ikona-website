import { execFile } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { promisify } from 'node:util'
import { describe, expect, it } from 'vitest'
import {
  buildProfessionalPlan,
  companyLocationMarketCondition,
  type CompanyRecord,
  DEVELOPMENT_STORE_DOMAIN,
  type MarketRecord,
  parseProfessionalArgs,
  type PriceListRecord,
  ProfessionalConfigError,
  type ProfessionalSnapshot,
  ProfessionalStoreError,
  readProfessionalConfig,
} from '../../shared/shopify/professional-provision'

const root = resolve(import.meta.dirname, '../..')
const exec = promisify(execFile)
const config = readProfessionalConfig(JSON.parse(readFileSync(resolve(root, 'config/professional-pricing.json'), 'utf8')) as unknown)
const scopes = ['read_companies', 'read_markets', 'read_products', 'write_companies', 'write_markets', 'write_products']

function priceList(id = 'gid://shopify/PriceList/1'): PriceListRecord {
  return {
    id,
    name: 'IKONA Professional prices',
    currency: 'GBP',
    adjustmentType: 'PERCENTAGE_DECREASE',
    adjustmentValue: 10,
    fixedPricesCount: 0,
  }
}

function company(): CompanyRecord {
  return {
    id: 'gid://shopify/Company/1',
    name: 'IKONA Test Salon',
    locationsTruncated: false,
    locations: [{
      id: 'gid://shopify/CompanyLocation/1',
      name: 'IKONA Test Salon UK',
      buyerExperience: { checkoutToDraft: false, paymentTermsName: null },
    }],
  }
}

function market(overrides: Partial<MarketRecord> = {}): MarketRecord {
  return {
    id: 'gid://shopify/Market/1',
    name: 'IKONA Professional UK',
    handle: 'ikona-professional-uk',
    status: 'ACTIVE',
    type: 'COMPANY_LOCATION',
    conditionTypes: ['COMPANY_LOCATION'],
    companyLocationApplication: 'SPECIFIED',
    companyLocationsTruncated: false,
    companyLocations: [{ id: 'gid://shopify/CompanyLocation/1', name: 'IKONA Test Salon UK' }],
    hasRegionsCondition: false,
    currency: 'GBP',
    localCurrencies: false,
    ...overrides,
  }
}

function products(): ProfessionalSnapshot['products'] {
  return ['genius-weft', 'nanos', 'invisi-tapes'].map((handle, productIndex) => ({
    handle,
    variantsTruncated: false,
    variants: Array.from({ length: 18 }, (_, variantIndex) => ({
      sku: `IK-TEST-${productIndex}-${variantIndex.toString().padStart(2, '0')}`,
      price: '10.00',
    })),
  }))
}

function snapshot(overrides: Partial<ProfessionalSnapshot> = {}): ProfessionalSnapshot {
  return {
    scopes,
    companies: [],
    companiesTruncated: false,
    markets: [],
    marketsTruncated: false,
    catalogues: [],
    cataloguesTruncated: false,
    priceLists: [],
    priceListsTruncated: false,
    products: products(),
    productsTruncated: false,
    ...overrides,
  }
}

function plan(overrides: Partial<ProfessionalSnapshot> = {}) {
  return buildProfessionalPlan({ domain: DEVELOPMENT_STORE_DOMAIN, config, snapshot: snapshot(overrides) })
}

describe('professional pricing provisioning', () => {
  it('reads the approved configuration', () => {
    expect(config.companyName).toBe('IKONA Test Salon')
    expect(config.locationName).toBe('IKONA Test Salon UK')
    expect(config.marketName).toBe('IKONA Professional UK')
    expect(config.catalogueTitle).toBe('IKONA Professional')
    expect(config.adjustmentType).toBe('PERCENTAGE_DECREASE')
    expect(config.adjustmentValue).toBe(10)
    expect(config.currency).toBe('GBP')
    expect(config.paymentTerms).toBe('none')
    expect(config.expectedVariantCount).toBe(54)
  })

  it('rejects configuration that changes the approved pricing', () => {
    expect(() => readProfessionalConfig({ ...config, adjustmentValue: 15 })).toThrow(ProfessionalConfigError)
    expect(() => readProfessionalConfig({ ...config, currency: 'USD' })).toThrow(ProfessionalConfigError)
    expect(() => readProfessionalConfig({ ...config, region: 'GB' })).toThrow(ProfessionalConfigError)
  })

  it('proposes one company, price list, location-only market, and pricing-only catalogue', () => {
    const result = plan()
    expect(result.operations.map(operation => operation.action)).toEqual([
      'create-company',
      'create-price-list',
      'create-market',
      'create-catalogue',
    ])
    expect(result.marketEligibility).toEqual({
      condition: 'COMPANY_LOCATION',
      applicationLevel: 'SPECIFIED',
      locationName: 'IKONA Test Salon UK',
      regionCondition: false,
      allCompanyLocations: false,
      futureLocations: false,
    })
    expect(result.catalogueAdjustment.fixedPriceOverrides).toBe(0)
    expect(result.createsPublication).toBe(false)
    expect(result.createsCustomer).toBe(false)
    expect(result.writesRetailPrices).toBe(false)
    expect(result.productInclusion.actualVariants).toBe(54)
    expect(result.customer.professionalCustomer).toBe('not-requested')
    expect(JSON.stringify(result.operations)).not.toContain('publication')
    expect(JSON.stringify(result.operations)).not.toContain('customer')
  })

  it('makes no changes when the approved resources already match', () => {
    const first = plan({
      companies: [company()],
      markets: [market()],
      priceLists: [priceList()],
      catalogues: [{
        id: 'gid://shopify/MarketCatalog/1',
        typename: 'MarketCatalog',
        title: 'IKONA Professional',
        status: 'ACTIVE',
        publicationId: null,
        marketIds: ['gid://shopify/Market/1'],
        marketsTruncated: false,
        companyLocationIds: [],
        companyLocationsTruncated: false,
        priceList: priceList(),
      }],
    })
    const second = plan({
      companies: [company()],
      markets: [market()],
      priceLists: [priceList()],
      catalogues: [{
        id: 'gid://shopify/MarketCatalog/1',
        typename: 'MarketCatalog',
        title: 'IKONA Professional',
        status: 'ACTIVE',
        publicationId: null,
        marketIds: ['gid://shopify/Market/1'],
        marketsTruncated: false,
        companyLocationIds: [],
        companyLocationsTruncated: false,
        priceList: priceList(),
      }],
    })
    expect(first.operations).toEqual([])
    expect(first.conflicts).toEqual([])
    expect(first.noChangesRequired).toBe(true)
    expect(first.hash).toBe(second.hash)
    expect(first.retailPrices).toHaveLength(54)
  })

  it('reports conflicts instead of changing an existing market, catalogue, or location', () => {
    const region = plan({
      companies: [company()],
      markets: [market({ hasRegionsCondition: true, conditionTypes: ['COMPANY_LOCATION', 'REGION'] })],
    })
    const everyone = plan({
      companies: [company()],
      markets: [market({ companyLocationApplication: 'ALL', companyLocations: [] })],
    })
    const published = plan({
      companies: [company()],
      markets: [market()],
      priceLists: [priceList()],
      catalogues: [{
        id: 'gid://shopify/MarketCatalog/1',
        typename: 'MarketCatalog',
        title: 'IKONA Professional',
        status: 'ACTIVE',
        publicationId: 'gid://shopify/Publication/1',
        marketIds: ['gid://shopify/Market/1'],
        marketsTruncated: false,
        companyLocationIds: [],
        companyLocationsTruncated: false,
        priceList: priceList(),
      }],
    })
    const fixed = plan({
      companies: [company()],
      markets: [market()],
      priceLists: [{ ...priceList(), fixedPricesCount: 2 }],
    })
    const direct = plan({
      companies: [company()],
      markets: [market()],
      priceLists: [priceList()],
      catalogues: [{
        id: 'gid://shopify/CompanyLocationCatalog/1',
        typename: 'CompanyLocationCatalog',
        title: 'IKONA Professional',
        status: 'ACTIVE',
        publicationId: null,
        marketIds: [],
        marketsTruncated: false,
        companyLocationIds: ['gid://shopify/CompanyLocation/1'],
        companyLocationsTruncated: false,
        priceList: priceList(),
      }],
    })
    const otherCompany = plan({
      companies: [{
        id: 'gid://shopify/Company/9',
        name: 'Another salon',
        locationsTruncated: false,
        locations: [{
          id: 'gid://shopify/CompanyLocation/9',
          name: 'IKONA Test Salon UK',
          buyerExperience: { checkoutToDraft: false, paymentTermsName: null },
        }],
      }],
    })
    expect(region.operations).toEqual([])
    expect(region.conflicts.join(' ')).toContain('was not changed')
    expect(everyone.conflicts.join(' ')).toContain('was not changed')
    expect(published.conflicts.join(' ')).toContain('was not changed')
    expect(fixed.conflicts.join(' ')).toContain('zero fixed prices')
    expect(direct.conflicts.join(' ')).toContain('was not changed')
    expect(otherCompany.operations).toEqual([])
    expect(otherCompany.conflicts.join(' ')).toContain('will not be moved')
  })

  it('does not propose creates when discovery or write scopes are incomplete', () => {
    const unread = plan({
      scopes: ['read_products', 'write_products'],
      companies: null,
      markets: null,
      catalogues: null,
      priceLists: null,
    })
    expect(unread.operations).toEqual([])
    expect(unread.missingScopes).toEqual(['read_companies', 'read_markets', 'write_companies', 'write_markets'])
    const unwritable = plan({ scopes: ['read_companies', 'read_markets', 'read_products', 'write_products'] })
    expect(unwritable.operations.map(operation => operation.action)).toContain('create-company')
    expect(unwritable.missingScopes).toEqual(['write_companies', 'write_markets'])
    expect(unwritable.noChangesRequired).toBe(false)
  })

  it('sends only the specified company location to a B2B market', () => {
    expect(companyLocationMarketCondition('gid://shopify/CompanyLocation/1')).toEqual({
      companyLocationIds: ['gid://shopify/CompanyLocation/1'],
    })
  })

  it('refuses a store other than the IKONA development store', () => {
    expect(() => buildProfessionalPlan({ domain: 'shop.myshopify.com', config, snapshot: snapshot() })).toThrow(ProfessionalStoreError)
  })

  it('requires an explicit apply confirmation and refuses another store before any Shopify call', async () => {
    expect(parseProfessionalArgs(['apply']).confirm).toBe(false)
    const unconfirmed = await run(['apply'])
    expect(unconfirmed.code).toBe(2)
    expect(unconfirmed.stderr).toContain('No Shopify changes were made')
    const otherStore = await run(['apply', '--confirm'], {
      NUXT_SHOPIFY_STORE_DOMAIN: 'shop.myshopify.com',
      NUXT_SHOPIFY_ADMIN_CLIENT_ID: 'test-client',
      NUXT_SHOPIFY_ADMIN_CLIENT_SECRET: 'test-secret',
    })
    expect(otherStore.code).toBe(2)
    expect(otherStore.stderr).toContain('not the IKONA development store')
    const missingCredentials = await run(['plan'], {
      NUXT_SHOPIFY_STORE_DOMAIN: DEVELOPMENT_STORE_DOMAIN,
      NUXT_SHOPIFY_ADMIN_CLIENT_ID: '',
      NUXT_SHOPIFY_ADMIN_CLIENT_SECRET: '',
    })
    expect(missingCredentials.code).toBe(2)
    expect(missingCredentials.stderr).toContain('No Shopify changes were made')
  })
})

function run(args: string[], environment: Record<string, string> = {}): Promise<{ code: number, stderr: string }> {
  return exec(process.execPath, ['scripts/provision-shopify-professional.ts', ...args], {
    cwd: root,
    env: { ...process.env, ...environment },
  }).then(output => ({ code: 0, stderr: output.stderr }))
    .catch((error: { code?: number, stderr?: string }) => ({ code: error.code ?? 0, stderr: error.stderr ?? '' }))
}
