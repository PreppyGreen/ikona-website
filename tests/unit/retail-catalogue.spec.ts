import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { shadeAvailabilitySummary } from '../../shared/content/shop.ts'
import { mapRetailCollection, type RetailCollectionQuery } from '../../shared/shopify/retail-catalogue'

function variant(id: string, shade: string, length: string, amount: string, available: boolean) {
  return {
    id,
    availableForSale: available,
    selectedOptions: [
      { name: 'Colour', value: shade },
      { name: 'Length', value: length },
    ],
    price: { amount, currencyCode: 'GBP' },
  }
}

function collection(overrides: Partial<RetailCollectionQuery['collection']> = {}): RetailCollectionQuery {
  return {
    collection: {
      id: 'gid://shopify/Collection/1',
      title: 'Genius Wefts',
      handle: 'genius-wefts',
      description: '',
      products: {
        pageInfo: { hasNextPage: false },
        nodes: [
          {
            id: 'gid://shopify/Product/1',
            handle: 'genius-weft',
            title: 'IKONA Genius Weft',
            description: '',
            options: [
              { name: 'Colour', values: ['Espresso', 'Dark Chocolate'] },
              { name: 'Length', values: ['20"', '22"'] },
            ],
            variants: {
              pageInfo: { hasNextPage: false },
              nodes: [
                variant('1', 'Espresso', '20"', '375.00', true),
                variant('2', 'Espresso', '22"', '425.00', true),
                variant('3', 'Dark Chocolate', '20"', '375.00', false),
                variant('4', 'Dark Chocolate', '22"', '425.00', false),
              ],
            },
          },
        ],
      },
      ...overrides,
    },
  }
}

describe('shade availability summary', () => {
  it('describes every, some, and no available shades from the counts', () => {
    expect(shadeAvailabilitySummary(6, 6)).toBe('6 shades')
    expect(shadeAvailabilitySummary(6, 2)).toBe('6 shades · 2 currently available')
    expect(shadeAvailabilitySummary(6, 1)).toBe('6 shades · 1 currently available')
    expect(shadeAvailabilitySummary(6, 0)).toBe('6 shades · All currently unavailable')
    expect(shadeAvailabilitySummary(0, 0)).toBe('')
  })
})

describe('retail catalogue mapping', () => {
  it('uses the lowest available Shopify price and marks unavailable shades', () => {
    const mapped = mapRetailCollection(collection(), { 'genius-weft': '85 g per pack' })
    expect(mapped?.products[0]).toMatchObject({
      startingPrice: '375.00',
      available: true,
      incomplete: false,
      packWeight: '85 g per pack',
      packWeightSource: 'catalogue',
      description: null,
    })
    expect(mapped?.products[0]?.shades).toEqual([
      { name: 'Espresso', label: 'Espresso', available: true, shadeHandle: 'shade-001' },
      { name: 'Dark Chocolate', label: 'Dark Chocolate', available: false, shadeHandle: 'shade-002' },
    ])
    expect(mapped?.products[0]?.lengths.map(length => length.label)).toEqual(['20 inch', '22 inch'])
  })

  it('keeps the lowest Shopify price when every variant is unavailable', () => {
    const source = collection()
    for (const node of source.collection!.products.nodes[0]!.variants.nodes) {
      node.availableForSale = false
    }
    const mapped = mapRetailCollection(source, { 'genius-weft': '85 g per pack' })
    expect(mapped?.products[0]?.startingPrice).toBe('375.00')
    expect(mapped?.products[0]?.available).toBe(false)
  })

  it('ignores a lower unavailable price when another variant can be bought', () => {
    const source = collection()
    source.collection!.products.nodes[0]!.variants.nodes.push({
      id: '5',
      availableForSale: false,
      selectedOptions: [
        { name: 'Colour', value: 'Caramel' },
        { name: 'Length', value: '20"' },
      ],
      price: { amount: '100.00', currencyCode: 'GBP' },
    })
    const mapped = mapRetailCollection(source, { 'genius-weft': '85 g per pack' })
    expect(mapped?.products[0]?.startingPrice).toBe('375.00')
  })

  it('uses the Shopify hair weight metafield instead of the catalogue fallback', () => {
    const source = collection()
    source.collection!.products.nodes[0]!.metafield = {
      value: '{"value":85.0,"unit":"GRAMS"}',
      type: 'weight',
    }
    const mapped = mapRetailCollection(source, { 'genius-weft': '50 g per pack' })
    expect(mapped?.products[0]?.packWeight).toBe('85 g per pack')
    expect(mapped?.products[0]?.packWeightSource).toBe('shopify')
  })

  it('returns null when Shopify has no collection', () => {
    expect(mapRetailCollection({ collection: null })).toBeNull()
  })

  it('does not render catalogue prices from the configuration file', () => {
    const files = [
      'app/pages/shop.vue',
      'app/pages/collections/[handle].vue',
      'app/components/shop/ShopProductFacts.vue',
      'shared/shopify/retail-catalogue.ts',
    ]
    for (const file of files) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(/375\.00|165\.00|195\.00/)
    }
  })
})
