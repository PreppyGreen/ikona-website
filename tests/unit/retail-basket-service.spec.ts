import { describe, expect, it } from 'vitest'
import { basketResponseDisposition, loadRetailBasket, prepareRetailCheckout } from '../../server/services/shopify/retail-basket'

const env = {
  NUXT_SHOPIFY_STORE_DOMAIN: 'ikona-development.myshopify.com',
  NUXT_SHOPIFY_STOREFRONT_PRIVATE_TOKEN: 'test-token',
}
const cartId = 'gid://shopify/Cart/kept-basket'

describe('retail basket service', () => {
  it('keeps a saved basket when Shopify cannot be reached', async () => {
    const fetchImpl: typeof fetch = async () => {
      throw new Error('network down')
    }
    const result = await loadRetailBasket(env, cartId, fetchImpl)
    expect(result).toMatchObject({ cartId, basket: null, expired: false })
    expect(result.unavailableMessage).toContain('still saved')
    expect(basketResponseDisposition(result)).toBe('keep')
    const checkout = await prepareRetailCheckout(env, cartId, fetchImpl)
    expect(checkout.url).toBeNull()
    expect(basketResponseDisposition(checkout.result)).toBe('keep')
  })

  it('clears only an expired or missing basket', () => {
    expect(basketResponseDisposition({ cartId: null, basket: null, expired: true, unavailableMessage: 'Your basket has expired. Please add the items again.' })).toBe('clear')
    expect(basketResponseDisposition({ cartId: null, basket: null, expired: false, unavailableMessage: null })).toBe('clear')
  })
})
