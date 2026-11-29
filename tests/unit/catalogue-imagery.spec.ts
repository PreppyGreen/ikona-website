import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildImageryPlan, type ImageryConfig, type ImagerySnapshot } from '../../shared/shopify/catalogue-imagery'
import { buildCataloguePlan, DEVELOPMENT_STORE_DOMAIN, PUBLICATION_SCOPES, readCatalogueConfig } from '../../shared/shopify/catalogue-provision'

const root = resolve(import.meta.dirname, '../..')
const imagery = JSON.parse(readFileSync(resolve(root, 'config/catalogue/imagery.json'), 'utf8')) as ImageryConfig

function snapshot(overrides: Partial<ImagerySnapshot> = {}): ImagerySnapshot {
  return {
    scopes: ['write_products', 'write_publications', 'read_publications'],
    products: imagery.products.map(product => ({ handle: product.handle, media: [], variants: [] })),
    collections: imagery.collections.map(collection => ({ handle: collection.handle, alt: null, imageUrl: null })),
    shades: imagery.shades.map(shade => ({ handle: shade.handle, hasSwatch: false })),
    files: [],
    publications: [{ id: 'gid://shopify/Publication/389252088138', name: 'Channel Catalog 389252088138 for Ikona Development Headless' }],
    publishedProducts: [],
    publishedCollections: [],
    ...overrides,
  }
}

describe('catalogue imagery', () => {
  it('keeps an existing Genius Weft image and does not upload a duplicate alt', () => {
    const primary = imagery.products[0]?.images[0]
    const plan = buildImageryPlan(imagery, snapshot({
      products: imagery.products.map(product => ({
        handle: product.handle,
        media: product.handle === 'genius-weft'
          ? [{ id: 'existing', alt: '' }, { id: 'primary', alt: primary?.alt ?? '' }]
          : [],
        variants: [],
      })),
    }))
    expect(plan.operations.filter(operation => operation.action === 'add-product-image' && operation.productHandle === 'genius-weft' && (operation.role === 'application' || operation.role === 'texture')).map(operation => operation.role)).toEqual(['application', 'texture'])
    expect(plan.operations.some(operation => operation.action === 'detach-product-media' && operation.productHandle === 'genius-weft' && operation.alt === '')).toBe(false)
    expect(plan.preserved.some(item => item.includes('Existing media on genius-weft'))).toBe(true)
    expect(plan.operations.some(operation => operation.action === 'feature-product-image' && operation.productHandle === 'genius-weft')).toBe(true)
  })

  it('detaches configured gallery images when file updates are allowed', () => {
    const plan = buildImageryPlan(imagery, snapshot({
      scopes: ['write_products', 'read_files', 'write_files'],
      products: imagery.products.map(product => ({
        handle: product.handle,
        media: product.handle === 'genius-weft'
          ? [{ id: 'tape', alt: '' }, { id: 'primary', alt: imagery.products[0]?.images[0]?.alt ?? '' }, { id: 'collection', alt: imagery.collections[0]?.alt ?? '' }]
          : [],
        variants: [],
      })),
      files: [],
    }))
    const detached = plan.operations.filter(operation => operation.action === 'detach-product-media')
    expect(detached.map(operation => operation.action === 'detach-product-media' ? operation.alt : '')).toEqual(['', imagery.collections[0]?.alt])
    expect(plan.operations.some(operation => operation.action === 'ensure-collection-file')).toBe(true)
  })
  it('replaces a shade reference that does not use the swatch alt', () => {
    const plan = buildImageryPlan(imagery, snapshot({
      scopes: ['write_products', 'write_files', 'write_publications', 'read_publications'],
      shades: imagery.shades.map(shade => ({ handle: shade.handle, hasSwatch: true, swatchAlt: 'Development placeholder. IKONA Genius Weft in Espresso. Provisional shade, not a commercial colour reference.' })),
    }))
    expect(plan.operations.filter(operation => operation.action === 'add-shade-swatch')).toHaveLength(6)
  })

  it('reports the files scope and does not plan shade uploads without it', () => {
    const plan = buildImageryPlan(imagery, snapshot())
    expect(plan.missingScopes).toEqual(['write_files'])
    expect(plan.operations.some(operation => operation.action === 'add-shade-swatch')).toBe(false)
    expect(plan.provisional).toBe(true)
  })

  it('publishes only resources that are not already on Ikona Development Headless', () => {
    const plan = buildImageryPlan(imagery, snapshot({
      scopes: ['write_products', 'write_files', 'write_publications', 'read_publications'],
      shades: imagery.shades.map(shade => ({ handle: shade.handle, hasSwatch: true })),
      publishedProducts: ['genius-weft'],
      publishedCollections: ['genius-wefts'],
    }))
    expect(plan.operations.find(operation => operation.action === 'publish')).toMatchObject({
      publicationId: 'gid://shopify/Publication/389252088138',
      productHandles: ['nano-extensions', 'invisi-tapes'],
      collectionHandles: ['hair-extensions', 'nano-extensions', 'invisi-tapes'],
    })
  })

  it('does not treat a publication titled only headless as the development channel', () => {
    const products = JSON.parse(readFileSync(resolve(root, 'config/catalogue/products.json'), 'utf8'))
    const shades = JSON.parse(readFileSync(resolve(root, 'config/catalogue/shades.json'), 'utf8'))
    const config = readCatalogueConfig(products, shades)
    const plan = buildCataloguePlan({
      domain: DEVELOPMENT_STORE_DOMAIN,
      config,
      snapshot: {
        scopes: ['read_products', 'write_products', ...PUBLICATION_SCOPES],
        products: [],
        collections: [],
        definitions: [],
        metaobjectDefinitionPresent: true,
        metaobjects: [],
        locations: [],
        publications: [{ id: 'gid://shopify/Publication/other', name: 'headless' }],
        publishedHeadlessProducts: [],
        publishedHeadlessCollections: [],
        inventoryLevels: [],
      },
      inventory: null,
      publish: true,
    })
    expect(plan.operations.some(operation => operation.action === 'publish')).toBe(false)
    expect(plan.conflicts.some(item => item.includes('Ikona Development Headless'))).toBe(true)
  })
})
