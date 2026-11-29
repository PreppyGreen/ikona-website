import { execFile } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { promisify } from 'node:util'
import { describe, expect, it } from 'vitest'
import {
  buildCataloguePlan,
  buildDesiredCatalogue,
  CATALOGUE_WRITE_SCOPES,
  CatalogueConfigError,
  CatalogueStoreError,
  type CatalogueSnapshot,
  DEVELOPMENT_STORE_DOMAIN,
  LOCATION_SCOPES,
  parseCatalogueArgs,
  parseInventoryCsv,
  PUBLICATION_SCOPES,
  readCatalogueConfig,
  type ShopDefinition,
  type ShopProduct,
  variantSku,
} from '../../shared/shopify/catalogue-provision'

const root = resolve(import.meta.dirname, '../..')
const exec = promisify(execFile)

const config = readCatalogueConfig(
  JSON.parse(readFileSync(resolve(root, 'config/catalogue/products.json'), 'utf8')) as unknown,
  JSON.parse(readFileSync(resolve(root, 'config/catalogue/shades.json'), 'utf8')) as unknown,
)

const definitionKeys = [
  ['PRODUCT', 'hair_weight', 'weight'],
  ['PRODUCT', 'application_method', 'single_line_text_field'],
  ['PRODUCT', 'hair_type', 'single_line_text_field'],
  ['PRODUCT', 'hair_quality', 'rich_text_field'],
  ['PRODUCT', 'benefits', 'list.single_line_text_field'],
  ['PRODUCT', 'specifications', 'rich_text_field'],
  ['PRODUCT', 'aftercare', 'rich_text_field'],
  ['PRODUCT', 'application_guidance', 'rich_text_field'],
  ['PRODUCT', 'pieces_per_pack', 'number_integer'],
  ['PRODUCT', 'professional_fitting', 'boolean'],
  ['PRODUCTVARIANT', 'shade', 'metaobject_reference'],
  ['PRODUCTVARIANT', 'length_inches', 'number_integer'],
  ['PRODUCTVARIANT', 'supplier_code', 'single_line_text_field'],
] as const

function definitions(): ShopDefinition[] {
  return definitionKeys.map(([ownerType, key, type]) => ({
    ownerType,
    namespace: 'custom',
    key,
    type,
    storefront: key === 'supplier_code' ? 'NONE' : 'PUBLIC_READ',
  }))
}

function emptySnapshot(overrides: Partial<CatalogueSnapshot> = {}): CatalogueSnapshot {
  return {
    scopes: ['read_products', 'read_inventory', 'read_customers', 'read_companies'],
    products: [],
    collections: [],
    definitions: definitions(),
    metaobjectDefinitionPresent: true,
    metaobjects: config.shades.map(shade => ({ handle: shade.handle, code: shade.code, hasSwatch: false })),
    locations: null,
    publications: null,
    publishedHeadlessProducts: null,
    publishedHeadlessCollections: null,
    inventoryLevels: null,
    ...overrides,
  }
}

function geniusProduct(): ShopProduct {
  const shades = ['Espresso', 'Champagne Blonde']
  const lengths = ['20"', '22"', '24"']
  const prices: Record<string, string> = { '20"': '375.00', '22"': '425.00', '24"': '475.00' }
  return {
    id: 'gid://shopify/Product/genius',
    handle: 'genius-weft',
    title: 'IKONA Genius Weft',
    description: '',
    mediaCount: 1,
    variantsTruncated: false,
    options: [
      { id: 'option-shade', name: 'Shade', values: shades },
      { id: 'option-length', name: 'Length', values: lengths },
    ],
    metafields: [],
    variants: shades.flatMap(shade => lengths.map(length => ({
      id: `variant-${shade}-${length}`,
      sku: null,
      selectedOptions: [
        { name: 'Shade', value: shade },
        { name: 'Length', value: length },
      ],
      price: prices[length] ?? '',
      inventoryPolicy: 'DENY',
      tracked: true,
      inventoryQuantity: 4,
      metafields: [],
    }))),
  }
}

describe('catalogue provisioning', () => {
  it('builds 54 unique SKUs and GBP prices from the configuration', () => {
    const variants = buildDesiredCatalogue(config)
    expect(variants).toHaveLength(54)
    expect(new Set(variants.map(variant => variant.sku)).size).toBe(54)
    expect(variantSku('GW', 20, '001')).toBe('IK-GW-20-001')
    expect(variantSku('NA', 22, '003')).toBe('IK-NA-22-003')
    expect(variantSku('IT', 24, '006')).toBe('IK-IT-24-006')
    expect(variants.find(variant => variant.sku === 'IK-GW-20-001')?.price).toBe('375.00')
    expect(variants.find(variant => variant.sku === 'IK-NA-22-003')?.price).toBe('195.00')
    expect(variants.find(variant => variant.sku === 'IK-IT-24-006')?.price).toBe('255.00')
    expect(variants.find(variant => variant.sku === 'IK-GW-20-001')?.shadeCode).toBe('001')
  })

  it('rejects a numeric shade code that would lose its leading zero', () => {
    const shades = JSON.parse(readFileSync(resolve(root, 'config/catalogue/shades.json'), 'utf8')) as { shades: { code: unknown }[] }
    shades.shades[0]!.code = 1
    expect(() => readCatalogueConfig(JSON.parse(readFileSync(resolve(root, 'config/catalogue/products.json'), 'utf8')), shades))
      .toThrow(CatalogueConfigError)
  })

  it('refuses every store other than the IKONA development store', () => {
    expect(() => buildCataloguePlan({
      domain: 'another-shop.myshopify.com',
      config,
      snapshot: emptySnapshot(),
      inventory: null,
      publish: false,
    })).toThrow(CatalogueStoreError)
    expect(DEVELOPMENT_STORE_DOMAIN).toBe('ikona-development.myshopify.com')
  })

  it('updates the existing Genius Weft product without replacing it or its stock', () => {
    const plan = buildCataloguePlan({
      domain: DEVELOPMENT_STORE_DOMAIN,
      config,
      snapshot: emptySnapshot({
        products: [geniusProduct()],
        collections: [
          { id: 'collection-genius', handle: 'genius-wefts', title: 'Genius Wefts', productHandles: ['genius-weft'] },
          { id: 'collection-home', handle: 'frontpage', title: 'Home page', productHandles: ['genius-weft'] },
        ],
        definitions: definitions().filter(definition => definition.key === 'hair_weight' || definition.key === 'hair_type'),
        metaobjectDefinitionPresent: false,
        metaobjects: [],
      }),
      inventory: null,
      publish: false,
    })
    expect(plan.operations.map(operation => operation.action)).toContain('rename-option')
    const created = plan.operations.flatMap(operation => operation.action === 'create-product' ? [operation.productHandle] : [])
    expect(created).toEqual(['nano-extensions', 'invisi-tapes'])
    expect(plan.operations.find(operation => operation.action === 'create-variants' && operation.productHandle === 'genius-weft')).toMatchObject({ skus: expect.arrayContaining(['IK-GW-20-002']) })
    expect(plan.operations.filter(operation => operation.action === 'assign-sku')).toHaveLength(6)
    expect(plan.inventoryWrites).toEqual([])
    expect(plan.preserved.some(item => item.includes('existing stock'))).toBe(true)
    expect(plan.preserved.some(item => item.includes('frontpage'))).toBe(true)
    expect(plan.conflicts).toEqual([])
    expect(plan.noChangesRequired).toBe(false)
    expect(plan.resources).toEqual({
      products: { actual: 1, desired: 3 },
      variants: { actual: 6, desired: 54 },
      shades: { actual: 0, desired: 6 },
      metafieldDefinitions: { actual: 2, desired: 13 },
      collections: { actual: 1, desired: 4 },
    })
    expect(plan.missingScopes).toEqual(expect.arrayContaining([...CATALOGUE_WRITE_SCOPES, ...LOCATION_SCOPES]))
    expect(plan.missingScopes).not.toEqual(expect.arrayContaining([...PUBLICATION_SCOPES]))
  })

  it('proposes no catalogue writes when the development catalogue already matches', () => {
    const desired = buildDesiredCatalogue(config)
    const products: ShopProduct[] = config.products.map(product => ({
      id: `product-${product.handle}`,
      handle: product.handle,
      title: product.title,
      description: 'Kept',
      mediaCount: 1,
      variantsTruncated: false,
      options: [
        { id: 'colour', name: 'Colour', values: [...new Set(desired.filter(variant => variant.productHandle === product.handle).map(variant => variant.shadeName))] },
        { id: 'length', name: 'Length', values: ['20"', '22"', '24"'] },
      ],
      metafields: [
        { namespace: 'custom', key: 'hair_weight', value: JSON.stringify({ value: product.hairWeightGrams, unit: 'GRAMS' }) },
        { namespace: 'custom', key: 'application_method', value: product.applicationMethod },
      ],
      variants: desired.filter(variant => variant.productHandle === product.handle).map(variant => ({
        id: variant.sku,
        sku: variant.sku,
        selectedOptions: [
          { name: 'Colour', value: variant.shadeName },
          { name: 'Length', value: variant.lengthLabel },
        ],
        price: variant.price,
        inventoryPolicy: 'DENY',
        tracked: true,
        inventoryQuantity: 0,
        metafields: [
          { namespace: 'custom', key: 'shade', value: `gid://shopify/Metaobject/${variant.shadeHandle}` },
          { namespace: 'custom', key: 'length_inches', value: String(variant.lengthInches) },
        ],
      })),
    }))
    const plan = buildCataloguePlan({
      domain: DEVELOPMENT_STORE_DOMAIN,
      config,
      snapshot: emptySnapshot({
        scopes: ['read_products', 'read_inventory', 'write_inventory', ...CATALOGUE_WRITE_SCOPES, ...LOCATION_SCOPES, ...PUBLICATION_SCOPES],
        products,
        collections: config.collections.map(collection => ({
          id: collection.handle,
          handle: collection.handle,
          title: collection.title,
          productHandles: collection.productHandles,
        })),
        locations: [{ id: 'location', name: 'Shop location' }],
        publications: [{ id: 'publication', name: 'Headless' }],
        inventoryLevels: [],
      }),
      inventory: null,
      publish: false,
    })
    expect(plan.operations).toEqual([])
    expect(plan.noChangesRequired).toBe(true)
    expect(plan.resources).toEqual({
      products: { actual: 3, desired: 3 },
      variants: { actual: 54, desired: 54 },
      shades: { actual: 6, desired: 6 },
      metafieldDefinitions: { actual: 13, desired: 13 },
      collections: { actual: 4, desired: 4 },
    })
    expect(plan.conflicts).toEqual([])
    expect(plan.inventoryWrites).toEqual([])
    expect(plan.missingScopes).toEqual([])
  })

  it('does not write inventory unless the current location quantity can be compared', () => {
    const blocked = buildCataloguePlan({
      domain: DEVELOPMENT_STORE_DOMAIN,
      config,
      snapshot: emptySnapshot({ products: [geniusProduct()] }),
      inventory: [{ sku: 'IK-GW-20-001', location: 'Shop location', quantity: 0 }],
      publish: false,
    })
    expect(blocked.inventoryWrites).toEqual([])
    expect(blocked.conflicts.some(item => item.includes('No quantities will be written'))).toBe(true)

    const allowed = buildCataloguePlan({
      domain: DEVELOPMENT_STORE_DOMAIN,
      config,
      snapshot: emptySnapshot({
        scopes: ['read_products', 'read_inventory', 'write_inventory', 'read_locations'],
        products: [geniusProduct()],
        locations: [{ id: 'location', name: 'Shop location' }],
        inventoryLevels: [{ sku: 'IK-GW-20-001', location: 'Shop location', quantity: 4 }],
      }),
      inventory: parseInventoryCsv('SKU,Location,Quantity\nIK-GW-20-001,Shop location,0\n'),
      publish: false,
    })
    expect(allowed.inventoryWrites).toEqual([{ sku: 'IK-GW-20-001', location: 'Shop location', quantity: 0, compareQuantity: 4 }])
  })

  it('recognises six assigned provisional shade swatches', () => {
    const plan = buildCataloguePlan({
      domain: DEVELOPMENT_STORE_DOMAIN,
      config,
      snapshot: emptySnapshot({
        metaobjects: config.shades.map(shade => ({ handle: shade.handle, code: shade.code, hasSwatch: true })),
      }),
      inventory: null,
      publish: false,
    })
    expect(plan.contentGaps).toContain('All six shade swatch images are assigned. They are provisional development assets. Commercial shade photography, colour family, undertone, hex, and description remain outstanding.')
    expect(plan.contentGaps.some(item => item.startsWith('Unconfirmed fields are left empty'))).toBe(true)
  })

  it('requires an explicit apply confirmation before any write', async () => {
    expect(parseCatalogueArgs(['apply']).confirm).toBe(false)
    const result = await exec(process.execPath, ['scripts/provision-shopify-catalogue.ts', 'apply'], { cwd: root })
      .then(output => ({ code: 0, stderr: output.stderr }))
      .catch((error: { code?: number, stderr?: string }) => ({ code: error.code ?? 0, stderr: error.stderr ?? '' }))
    expect(result.code).toBe(2)
    expect(result.stderr).toContain('No Shopify changes were made')
  })
})
