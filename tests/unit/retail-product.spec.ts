import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DEVELOPMENT_STORE_DOMAIN } from '../../shared/shopify/catalogue-provision'
import type { ShopifyEnv } from '../../shared/shopify/config'
import { mapRetailProductDetail, selectRetailVariant, toPublicRetailProduct, type RetailProductQuery } from '../../shared/shopify/retail-product'
import { addRetailProductLine } from '../../server/services/shopify/retail-product'

function variant(id: string, shade: string, length: string, amount: string, available: boolean, quantity: number | null = available ? 4 : 0) {
  return {
    id,
    availableForSale: available,
    quantityAvailable: quantity,
    selectedOptions: [
      { name: 'Colour', value: shade },
      { name: 'Length', value: length },
    ],
    price: { amount, currencyCode: 'GBP' },
  }
}

function query(overrides: Partial<NonNullable<RetailProductQuery['product']>> = {}): RetailProductQuery {
  return {
    shop: { taxesIncluded: true },
    product: {
      id: 'gid://shopify/Product/1',
      handle: 'genius-weft',
      title: 'IKONA Genius Weft',
      description: '',
      options: [],
      metafields: [
        { namespace: 'custom', key: 'hair_weight', value: '{"value":85.0,"unit":"GRAMS"}', type: 'weight' },
        { namespace: 'custom', key: 'aftercare', value: '', type: 'rich_text_field' },
        { namespace: 'custom', key: 'application_guidance', value: '{"type":"root","children":[{"type":"paragraph","children":[{"type":"text","value":"Apply with a stylist."}]}]}', type: 'rich_text_field' },
      ],
      variants: {
        pageInfo: { hasNextPage: false },
        nodes: [
          variant('gid://shopify/ProductVariant/1', 'Espresso', '20"', '375.0', true),
          variant('gid://shopify/ProductVariant/2', 'Espresso', '22"', '425.00', false),
          variant('gid://shopify/ProductVariant/3', 'Dark Chocolate', '20"', '375.00', false),
        ],
      },
      ...overrides,
    },
  }
}

const env: ShopifyEnv = {
  NUXT_SHOPIFY_STORE_DOMAIN: DEVELOPMENT_STORE_DOMAIN,
  NUXT_SHOPIFY_STOREFRONT_PRIVATE_TOKEN: 'storefront-private-token-value',
  NUXT_SHOPIFY_LIVE_WRITE: 'true',
}

describe('retail product detail', () => {
  it('maps the selected variant, pack weight, and only the Shopify guidance that exists', () => {
    const mapped = mapRetailProductDetail(query())
    expect(mapped).toMatchObject({
      title: 'IKONA Genius Weft',
      description: null,
      taxesIncluded: true,
      packWeight: '85 g per pack',
      incomplete: false,
    })
    expect(mapped?.shades.map(shade => shade.value)).toEqual(['shade-001', 'shade-002'])
    expect(mapped?.shades[1]?.available).toBe(false)
    expect(mapped?.lengths.map(length => length.label)).toEqual(['20 inch', '22 inch'])
    expect(mapped?.variants[0]?.price).toBe('375.00')
    expect(mapped?.sections).toEqual([
      { id: 'application', title: 'Application', body: 'Apply with a stylist.' },
    ])
    const published = JSON.stringify(toPublicRetailProduct(mapped!))
    expect(published).not.toContain('gid://shopify/ProductVariant')
    expect(published).not.toContain('checkout')
  })

  it('selects a direct shade and length, and otherwise prefers an available variant', () => {
    const mapped = toPublicRetailProduct(mapRetailProductDetail(query())!)
    expect(selectRetailVariant(mapped, { shade: 'shade-002', length: '20' })).toEqual({ shade: 'shade-002', length: '20' })
    expect(selectRetailVariant(mapped)).toEqual({ shade: 'shade-001', length: '20' })
    expect(selectRetailVariant(mapped, { shade: 'espresso', length: '22 inch' })).toEqual({ shade: 'shade-001', length: '22' })
  })

  it('does not create a basket for a store other than the development store', async () => {
    const calls: string[] = []
    const fetchImpl = (async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as { query: string }
      calls.push(body.query)
      return new Response(JSON.stringify({ data: query() }), { status: 200 })
    }) as typeof fetch
    const result = await addRetailProductLine({
      env: { ...env, NUXT_SHOPIFY_STORE_DOMAIN: 'another-shop.myshopify.com', NUXT_SHOPIFY_LIVE_WRITE: 'true' },
      handle: 'genius-weft',
      shade: 'shade-001',
      length: '20',
      quantity: 1,
      cartId: null,
      fetchImpl,
    })
    expect(result).toMatchObject({ ok: false, status: 503 })
    expect(calls.some(queryText => queryText.includes('cartCreate'))).toBe(false)
  })

  it('confirms the added line and keeps the basket identifier out of the confirmation', async () => {
    const fetchImpl = (async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as { query: string }
      if (body.query.includes('cartCreate')) {
        return new Response(JSON.stringify({
          data: {
            cartCreate: {
              cart: {
                id: 'gid://shopify/Cart/secret-basket-token',
                checkoutUrl: 'https://ikona-development.myshopify.com/cart/c/secret',
                totalQuantity: 1,
                buyerIdentity: { countryCode: 'GB' },
                discountCodes: [],
                discountAllocations: [],
                cost: {
                  subtotalAmount: { amount: '375.00', currencyCode: 'GBP' },
                  totalAmount: { amount: '375.00', currencyCode: 'GBP' },
                  totalTaxAmount: null,
                },
                lines: {
                  nodes: [{
                    id: 'gid://shopify/CartLine/1',
                    quantity: 1,
                    cost: {
                      amountPerQuantity: { amount: '375.00', currencyCode: 'GBP' },
                      subtotalAmount: { amount: '375.00', currencyCode: 'GBP' },
                      totalAmount: { amount: '375.00', currencyCode: 'GBP' },
                    },
                    merchandise: {
                      id: 'gid://shopify/ProductVariant/1',
                      sku: 'IK-GW-20-001',
                      title: 'Espresso / 20"',
                      availableForSale: true,
                      quantityAvailable: 4,
                      selectedOptions: [
                        { name: 'Colour', value: 'Espresso' },
                        { name: 'Length', value: '20"' },
                      ],
                      price: { amount: '375.00', currencyCode: 'GBP' },
                      image: null,
                      product: { handle: 'genius-weft', title: 'IKONA Genius Weft', metafield: null },
                      metafield: null,
                    },
                  }],
                },
              },
              userErrors: [],
              warnings: [],
            },
          },
        }), { status: 200 })
      }
      return new Response(JSON.stringify({ data: query() }), { status: 200 })
    }) as typeof fetch
    const result = await addRetailProductLine({
      env,
      handle: 'genius-weft',
      shade: 'shade-001',
      length: '20',
      quantity: 1,
      cartId: null,
      fetchImpl,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) {
      return
    }
    expect(result.confirmation).toEqual({
      productTitle: 'IKONA Genius Weft',
      shade: 'Espresso',
      length: '20 inch',
      quantity: 1,
      unitPrice: '375.00',
    })
    expect(JSON.stringify(result.confirmation)).not.toContain('secret')
    expect(JSON.stringify(result.confirmation)).not.toContain('checkout')
  })

  it('does not publish a checkout link from the product page', () => {
    const page = readFileSync('app/pages/products/[handle].vue', 'utf8')
    const purchase = readFileSync('app/components/product/ProductPurchase.vue', 'utf8')
    expect(page).not.toContain('checkoutUrl')
    expect(purchase).not.toContain('/basket')
    expect(purchase).not.toContain('free delivery')
  })
})
