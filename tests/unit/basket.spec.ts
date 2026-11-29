import { execFile } from 'node:child_process'
import { resolve } from 'node:path'
import { promisify } from 'node:util'
import { describe, expect, it } from 'vitest'
import {
  addBasketLines,
  assertBasketDevelopmentStore,
  BasketStoreError,
  createBasket,
  decimalAmount,
  indexVariantsBySku,
  lookupVariants,
  mapCart,
  readBasket,
  removeBasketLines,
  restoreRetailBuyer,
  toPublicBasket,
  updateBasketBuyer,
  updateBasketLines,
  type BasketGateway,
} from '../../shared/shopify/basket'
import { DEVELOPMENT_STORE_DOMAIN } from '../../shared/shopify/catalogue-provision'
import { validateDevelopmentStore } from '../../shared/shopify/live'
import { redact } from '../../shared/logging/redact'
import { sanitiseShopifyText } from '../../shared/shopify/sanitize'
import type { CartPayload } from '../../shared/shopify/types'

const exec = promisify(execFile)
const root = resolve(import.meta.dirname, '../..')
const cartId = 'gid://shopify/Cart/secret-basket-token'
const checkoutUrl = 'https://ikona-development.myshopify.com/checkouts/cn/secret-checkout-token?key=secret'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

function cart(amount = '375.00', quantity = 1): CartPayload {
  return {
    id: cartId,
    checkoutUrl,
    totalQuantity: quantity,
    buyerIdentity: { countryCode: 'GB' },
    discountCodes: [{ code: 'WELCOME', applicable: false }],
    discountAllocations: [],
    cost: {
      subtotalAmount: { amount, currencyCode: 'GBP' },
      totalAmount: { amount, currencyCode: 'GBP' },
      totalTaxAmount: { amount: '62.50', currencyCode: 'GBP' },
    },
    lines: {
      nodes: [{
        id: 'gid://shopify/CartLine/1',
        quantity,
        cost: {
          amountPerQuantity: { amount: '375.00', currencyCode: 'GBP' },
          subtotalAmount: { amount, currencyCode: 'GBP' },
          totalAmount: { amount, currencyCode: 'GBP' },
        },
        merchandise: {
          id: 'gid://shopify/ProductVariant/1',
          sku: 'IK-GW-20-001',
          title: 'Espresso / 20"',
          availableForSale: true,
          quantityAvailable: 10,
          selectedOptions: [
            { name: 'Colour', value: 'Espresso' },
            { name: 'Length', value: '20"' },
          ],
          price: { amount: '375.00', currencyCode: 'GBP' },
          image: { url: 'https://cdn.shopify.com/variant.jpg', altText: 'Espresso' },
          product: {
            handle: 'genius-weft',
            title: 'IKONA Genius Weft',
            metafield: { value: '{"value":85,"unit":"GRAMS"}', type: 'weight' },
          },
          metafield: {
            reference: {
              handle: 'shade-001',
              field: { reference: { image: { url: 'https://cdn.shopify.com/swatch.jpg', altText: 'Espresso swatch' } } },
            },
          },
        },
      }],
    },
  }
}

describe('retail basket contract', () => {
  it('maps Shopify money, merchandise, shade, and informational hair weight', () => {
    const basket = mapCart(cart())
    expect(basket?.currency).toBe('GBP')
    expect(basket?.countryCode).toBe('GB')
    expect(basket?.subtotal).toEqual({ amount: '375.00', currencyCode: 'GBP' })
    expect(basket?.total).toEqual({ amount: '375.00', currencyCode: 'GBP' })
    expect(basket?.tax).toEqual({ amount: '62.50', currencyCode: 'GBP' })
    expect(basket?.discounts).toEqual([{ code: 'WELCOME', applicable: false, amount: null }])
    expect(basket?.lines[0]).toMatchObject({
      merchandiseId: 'gid://shopify/ProductVariant/1',
      sku: 'IK-GW-20-001',
      productHandle: 'genius-weft',
      productTitle: 'IKONA Genius Weft',
      colour: 'Espresso',
      length: '20"',
      shadeHandle: 'shade-001',
      shadeSwatchUrl: 'https://cdn.shopify.com/swatch.jpg',
      unitPrice: { amount: '375.00', currencyCode: 'GBP' },
      lineTotal: { amount: '375.00', currencyCode: 'GBP' },
      hairWeightGrams: 85,
      hairWeightTotalGrams: 85,
    })
    expect(decimalAmount('375.0')).toBe('375.00')
    expect(decimalAmount('1125.00')).toBe('1125.00')
  })

  it('finds variants by SKU and reports a missing SKU', () => {
    const index = indexVariantsBySku([
      { id: 'gid://shopify/ProductVariant/20', sku: 'IK-GW-20-001', availableForSale: true, quantityAvailable: 10, price: { amount: '375.00', currencyCode: 'GBP' } },
      { id: 'gid://shopify/ProductVariant/22', sku: 'IK-GW-22-001', availableForSale: true, quantityAvailable: 10, price: { amount: '425.00', currencyCode: 'GBP' } },
    ])
    expect(lookupVariants(index, ['IK-GW-22-001', 'IK-GW-24-001'])).toMatchObject({
      found: [{ sku: 'IK-GW-22-001' }],
      missing: ['IK-GW-24-001'],
    })
  })

  it('keeps Shopify warnings and user errors for stock', () => {
    const basket = mapCart(cart(), [{ field: ['lines'], message: 'Sold out', code: 'MERCHANDISE_OUT_OF_STOCK' }], [{ code: 'MERCHANDISE_NOT_ENOUGH_STOCK', message: 'Only 10 available', target: 'gid://shopify/CartLine/1' }])
    expect(basket?.unavailable).toBe(true)
    expect(basket?.messages).toContain('Sold out')
    expect(basket?.warnings[0]?.code).toBe('MERCHANDISE_NOT_ENOUGH_STOCK')
  })

  it('treats an unknown basket as absent', async () => {
    const gateway: BasketGateway = { async request() { return { cart: null } } }
    const result = await readBasket(DEVELOPMENT_STORE_DOMAIN, gateway, cartId)
    expect(result.basket).toBeNull()
    expect(result.messages[0]).toContain('did not return a basket')
  })

  it('sends create, add, update, and remove to the Storefront cart mutations', async () => {
    const calls: { query: string, variables?: Record<string, unknown> }[] = []
    const gateway: BasketGateway = {
      async request(query, variables) {
        calls.push({ query, variables })
        const payload = { cart: cart('750.00', 2), userErrors: [], warnings: [] }
        if (query.includes('cartCreate')) return { cartCreate: payload }
        if (query.includes('cartLinesAdd')) return { cartLinesAdd: payload }
        if (query.includes('cartLinesUpdate')) return { cartLinesUpdate: { cart: cart('1125.00', 3), userErrors: [], warnings: [] } }
        return { cartLinesRemove: { cart: cart('0.00', 0), userErrors: [], warnings: [] } }
      },
    }
    const created = await createBasket(DEVELOPMENT_STORE_DOMAIN, gateway, [{ merchandiseId: 'gid://shopify/ProductVariant/1', quantity: 1 }])
    await addBasketLines(DEVELOPMENT_STORE_DOMAIN, gateway, created.basket!.id, [{ merchandiseId: 'gid://shopify/ProductVariant/1', quantity: 1 }])
    await updateBasketLines(DEVELOPMENT_STORE_DOMAIN, gateway, created.basket!.id, [{ id: 'gid://shopify/CartLine/1', quantity: 3 }])
    await removeBasketLines(DEVELOPMENT_STORE_DOMAIN, gateway, created.basket!.id, ['gid://shopify/CartLine/1'])
    expect(calls.map(call => call.query)).toEqual([
      expect.stringContaining('cartCreate'),
      expect.stringContaining('cartLinesAdd'),
      expect.stringContaining('cartLinesUpdate'),
      expect.stringContaining('cartLinesRemove'),
    ])
    expect(calls[0]?.variables).toMatchObject({ input: { buyerIdentity: { countryCode: 'GB' }, lines: [{ merchandiseId: 'gid://shopify/ProductVariant/1', quantity: 1 }] } })
    expect(created.basket?.total.amount).toBe('750.00')
  })

  it('sets professional buyer identity on cart creation before any lines are added', async () => {
    const calls: { query: string, variables?: Record<string, unknown> }[] = []
    const gateway: BasketGateway = {
      async request(query, variables) {
        calls.push({ query, variables })
        return { cartCreate: { cart: cart(), userErrors: [], warnings: [] } }
      },
    }
    await createBasket(DEVELOPMENT_STORE_DOMAIN, gateway, [], {
      countryCode: 'GB',
      customerAccessToken: 'customer-access-token',
      companyLocationId: 'gid://shopify/CompanyLocation/45099090250',
    })
    expect(calls[0]?.query).toContain('cartCreate')
    expect(calls[0]?.variables).toEqual({
      input: {
        buyerIdentity: {
          countryCode: 'GB',
          customerAccessToken: 'customer-access-token',
          companyLocationId: 'gid://shopify/CompanyLocation/45099090250',
        },
      },
    })
    expect(JSON.stringify(calls[0]?.variables)).not.toContain('lines')
  })

  it('refuses basket mutations for every store other than the IKONA development store', async () => {
    let called = false
    const gateway: BasketGateway = { async request() { called = true; return {} } }
    await expect(createBasket('another-shop.myshopify.com', gateway, [])).rejects.toBeInstanceOf(BasketStoreError)
    expect(called).toBe(false)
    expect(() => assertBasketDevelopmentStore('ikona-development.myshopify.com')).not.toThrow()
  })

  it('does not run a live basket check against another domain', async () => {
    const queries: string[] = []
    const report = await validateDevelopmentStore({
      NUXT_SHOPIFY_STORE_DOMAIN: 'another-shop.myshopify.com',
      NUXT_SHOPIFY_STOREFRONT_PRIVATE_TOKEN: 'storefront-private-token-value',
      NUXT_SHOPIFY_LIVE_WRITE: 'true',
    }, async (_url, init) => {
      queries.push(String(init?.body))
      return jsonResponse({ errors: [{ message: 'unused' }] }, 401)
    })
    expect(report.checks.find(item => item.name === 'basket')?.status).toBe('failed')
    expect(report.checks.find(item => item.name === 'basket')?.detail).toContain('not the IKONA development store')
    expect(queries.some(query => query.includes('cartCreate'))).toBe(false)
    expect(report.basket).toBeNull()
  })

  it('redacts checkout URLs and basket identifiers', () => {
    const basket = mapCart(cart())
    const published = JSON.stringify(toPublicBasket(basket))
    expect(published).not.toContain(cartId)
    expect(published).not.toContain('secret-checkout-token')
    expect(published).toContain('ikona-development.myshopify.com')
    expect(redact({ checkoutUrl, cartId, sku: 'IK-GW-20-001' })).toEqual({
      checkoutUrl: '[redacted]',
      cartId: '[redacted]',
      sku: 'IK-GW-20-001',
    })
    const message = sanitiseShopifyText(`Basket ${cartId} at ${checkoutUrl}`, [])
    expect(message).not.toContain(cartId)
    expect(message).not.toContain('secret-checkout-token')
    expect(message).toContain('[redacted-basket]')
    expect(message).toContain('[redacted-checkout]')
  })

  it('applies professional buyer identity and invalidates a basket that stays professional', async () => {
    const calls: { variables?: Record<string, unknown> }[] = []
    const gateway: BasketGateway = {
      async request(_query, variables) {
        calls.push({ variables })
        const identity = variables?.buyerIdentity as { companyLocationId?: string | null } | undefined
        const cleared = identity?.companyLocationId === null
        return {
          cartBuyerIdentityUpdate: {
            cart: {
              ...cart(),
              buyerIdentity: {
                countryCode: 'GB',
                purchasingCompany: cleared ? null : { location: { id: 'gid://shopify/CompanyLocation/1' } },
              },
            },
            userErrors: [],
            warnings: [],
          },
        }
      },
    }
    const applied = await updateBasketBuyer(DEVELOPMENT_STORE_DOMAIN, gateway, cartId, {
      countryCode: 'GB',
      customerAccessToken: 'customer-access-token',
      companyLocationId: 'gid://shopify/CompanyLocation/1',
    })
    expect(applied.basket?.purchasingLocationId).toBe('gid://shopify/CompanyLocation/1')
    expect(JSON.stringify(toPublicBasket(applied.basket))).not.toContain('CompanyLocation')
    expect(JSON.stringify(toPublicBasket(applied.basket))).not.toContain('customer-access-token')
    const restored = await restoreRetailBuyer(DEVELOPMENT_STORE_DOMAIN, gateway, cartId, { 'IK-GW-20-001': '375.00' })
    expect(restored.invalidated).toBe(false)
    expect(restored.basket?.checkoutUrl).toContain('https://')
    const stuck: BasketGateway = {
      async request() {
        return {
          cartBuyerIdentityUpdate: {
            cart: { ...cart(), buyerIdentity: { countryCode: 'GB', purchasingCompany: { location: { id: 'gid://shopify/CompanyLocation/1' } } } },
            userErrors: [],
            warnings: [],
          },
        }
      },
    }
    const rejected = await restoreRetailBuyer(DEVELOPMENT_STORE_DOMAIN, stuck, cartId, { 'IK-GW-20-001': '375.00' })
    expect(rejected.invalidated).toBe(true)
    expect(rejected.basket).toBeNull()
    expect(JSON.stringify(rejected)).not.toContain('secret-checkout-token')
    expect(calls[1]?.variables).toMatchObject({ buyerIdentity: { customerAccessToken: null, companyLocationId: null, countryCode: 'GB' } })
  })

  it('requires an explicit write opt-in before the basket command calls Shopify', async () => {
    const refused = await exec(process.execPath, ['scripts/validate-shopify-basket.ts'], {
      cwd: root,
      env: { PATH: process.env.PATH, NUXT_SHOPIFY_STORE_DOMAIN: 'another-shop.myshopify.com' },
    }).then(() => ({ code: 0, stderr: '' })).catch((error: { code?: number, stderr?: string }) => ({ code: error.code ?? 0, stderr: error.stderr ?? '' }))
    expect(refused.code).toBe(2)
    expect(refused.stderr).toContain('not the IKONA development store')

    const readOnly = await exec(process.execPath, ['scripts/validate-shopify-basket.ts'], {
      cwd: root,
      env: { PATH: process.env.PATH, NUXT_SHOPIFY_STORE_DOMAIN: DEVELOPMENT_STORE_DOMAIN },
    }).then(() => ({ code: 0, stderr: '' })).catch((error: { code?: number, stderr?: string }) => ({ code: error.code ?? 0, stderr: error.stderr ?? '' }))
    expect(readOnly.code).toBe(2)
    expect(readOnly.stderr).toContain('No Shopify changes were made')
  })
})
