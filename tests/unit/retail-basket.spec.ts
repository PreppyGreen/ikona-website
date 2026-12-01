import { describe, expect, it } from 'vitest'
import { mapCart } from '../../shared/shopify/basket'
import { checkoutDestination, toShopperBasket } from '../../shared/shopify/retail-basket'
import { emptyShopperBasket, isBasketLineKey, isStockAdjustmentMessage, quantityIncreaseDisabled, stockAdjustmentMessage } from '../../shared/shopify/shopper-basket'
import type { CartPayload } from '../../shared/shopify/types'

const cartId = 'gid://shopify/Cart/secret-basket-token'

function cart(quantity = 1, available = true): CartPayload {
  return {
    id: cartId,
    checkoutUrl: 'https://ikona-development.myshopify.com/cart/c/secret-checkout-token',
    totalQuantity: quantity,
    buyerIdentity: { countryCode: 'GB' },
    discountCodes: [],
    discountAllocations: [],
    cost: {
      subtotalAmount: { amount: quantity === 2 ? '750.00' : '375.00', currencyCode: 'GBP' },
      totalAmount: { amount: quantity === 2 ? '750.00' : '375.00', currencyCode: 'GBP' },
      totalTaxAmount: null,
    },
    lines: {
      nodes: [{
        id: 'gid://shopify/CartLine/line-1',
        quantity,
        cost: {
          amountPerQuantity: { amount: '375.00', currencyCode: 'GBP' },
          subtotalAmount: { amount: '375.00', currencyCode: 'GBP' },
          totalAmount: { amount: quantity === 2 ? '750.00' : '375.00', currencyCode: 'GBP' },
        },
        merchandise: {
          id: 'gid://shopify/ProductVariant/1',
          sku: 'IK-GW-20-001',
          title: 'Espresso / 20"',
          availableForSale: available,
          quantityAvailable: available ? 10 : 0,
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
          metafield: { reference: { handle: 'shade-001', field: { reference: { image: { url: 'https://cdn.shopify.com/swatch.jpg', altText: null } } } } },
        },
      }],
    },
  }
}

describe('shopper basket', () => {
  it('publishes the pack total without the basket identifier or a checkout URL', () => {
    const view = toShopperBasket(mapCart(cart(2)), true)
    const published = JSON.stringify(view)
    expect(view.totalQuantity).toBe(2)
    expect(view.subtotal).toBe('£750.00')
    expect(view.lines[0]).toMatchObject({
      shade: 'Espresso',
      length: '20"',
      packGrams: 85,
      unitPrice: '£375.00',
      lineTotal: '£750.00',
      quantity: 2,
    })
    expect(view.taxesIncluded).toBe(true)
    expect(view.checkoutReady).toBe(true)
    expect(published).not.toContain(cartId)
    expect(published).not.toContain('CartLine')
    expect(published).not.toContain('secret-checkout')
    expect(published).not.toContain('cdn.shopify.com')
    expect(isBasketLineKey(view.lines[0]?.id ?? '')).toBe(true)
    expect(checkoutDestination('https://ikona-development.myshopify.com/cart/c/secret')).toContain('https://')
    expect(checkoutDestination('http://ikona-development.myshopify.com/cart/c/secret')).toBeNull()
  })

  it('blocks checkout when a line cannot be bought and explains a reduced quantity', () => {
    const view = toShopperBasket(mapCart(cart(1, false)), true)
    expect(view.checkoutReady).toBe(false)
    expect(view.unavailable).toBe(true)
    expect(stockAdjustmentMessage(3)).toBe('Only 3 packs of this shade and length are currently available. We\'ve updated your basket.')
    expect(isStockAdjustmentMessage(stockAdjustmentMessage(3))).toBe(true)
    expect(isStockAdjustmentMessage('Your basket has expired. Please add the items again.')).toBe(false)
    expect(quantityIncreaseDisabled(10, 10, true, false)).toBe(true)
    expect(quantityIncreaseDisabled(9, 10, true, false)).toBe(false)
    expect(quantityIncreaseDisabled(1, null, true, false)).toBe(false)
    expect(quantityIncreaseDisabled(1, 10, true, true)).toBe(true)
    expect(quantityIncreaseDisabled(1, 0, true, false)).toBe(true)
    expect(isBasketLineKey(cartId)).toBe(false)
    expect(emptyShopperBasket().checkoutReady).toBe(false)
  })
})