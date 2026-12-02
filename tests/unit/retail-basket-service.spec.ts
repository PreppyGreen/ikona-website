import { describe, expect, it } from 'vitest'
import { basketLineKey, toShopperBasket } from '../../shared/shopify/retail-basket'
import { GUEST_AUDIENCE, retailBasketChange, retailProductSelection } from '../../shared/shopify/retail-identity'
import { basketResponseDisposition, changeRetailBasketLine, loadRetailBasket, prepareRetailCheckout } from '../../server/services/shopify/retail-basket'
import { resolveRetailAudience } from '../../server/services/shopify/retail-audience'
import { retireRetailSession } from '../../server/services/shopify/retail-session'
import type { CartPayload } from '../../shared/shopify/types'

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
    expect(basketResponseDisposition({ cartId: null, basket: null, expired: true, unavailableMessage: 'Your basket has expired. Please add the items again.', identityConfirmed: false })).toBe('clear')
    expect(basketResponseDisposition({ cartId: null, basket: null, expired: false, unavailableMessage: null, identityConfirmed: false })).toBe('clear')
  })

  it('confirms a retail customer with the server token and ignores a browser-supplied identity', async () => {
    const hostile = {
      id: 'aaaaaaaaaaaaaaaaaaaaaa',
      quantity: 1,
      customerAccessToken: 'browser-token',
      customerId: 'gid://shopify/Customer/9',
      companyLocationId: 'gid://shopify/CompanyLocation/1',
    }
    expect(retailBasketChange(hostile)).toEqual({ id: hostile.id, quantity: 1 })
    expect(JSON.stringify(retailProductSelection({ ...hostile, shade: 'espresso', length: '20' }))).not.toContain('browser-token')
    const identities: unknown[] = []
    const fetchImpl = cartFetch((query, variables) => {
      if (query.includes('cartBuyerIdentityUpdate')) {
        identities.push(variables?.buyerIdentity)
        return mutation(payload('gid://shopify/Customer/5770'))
      }
      return { cart: payload(null) }
    })
    const checkout = await prepareRetailCheckout(env, cartId, fetchImpl, async () => ({ signedIn: true, accessToken: 'server-token' }))
    expect(identities).toEqual([{ countryCode: 'GB', customerAccessToken: 'server-token', companyLocationId: null }])
    expect(checkout.url).toMatch(/^https:\/\/ikona-development\.myshopify\.com\//)
    expect(checkout.result.basket?.subtotal.amount).toBe('375.00')
    expect(checkout.result.basket?.lines).toHaveLength(1)
    const view = toShopperBasket(checkout.result.basket, true, checkout.result.identityConfirmed)
    expect(view.checkoutReady).toBe(true)
    expect(JSON.stringify(view)).not.toContain('server-token')
    expect(JSON.stringify(view)).not.toContain('gid://')
  })

  it('reconciles an existing basket to the approved company location', async () => {
    const locationId = 'gid://shopify/CompanyLocation/45186023754'
    const identities: unknown[] = []
    const fetchImpl = cartFetch((query, variables) => {
      if (query.includes('cartBuyerIdentityUpdate')) {
        identities.push(variables?.buyerIdentity)
        return mutation({
          ...payload(null, locationId),
          lines: {
            nodes: [{
              id: 'gid://shopify/CartLine/1',
              quantity: 1,
              merchandise: {
                __typename: 'ProductVariant',
                id: 'gid://shopify/ProductVariant/1',
                sku: 'IK-GW-20-001',
                title: 'Espresso / 20 inch',
                availableForSale: true,
                quantityAvailable: 4,
                selectedOptions: [{ name: 'Colour', value: 'Espresso' }, { name: 'Length', value: '20 inch' }],
                price: { amount: '337.50', currencyCode: 'GBP' },
                product: { handle: 'genius-weft', title: 'IKONA Genius Weft' },
              },
              cost: {
                amountPerQuantity: { amount: '337.50', currencyCode: 'GBP' },
                totalAmount: { amount: '337.50', currencyCode: 'GBP' },
              },
            }],
          },
          cost: {
            totalAmount: { amount: '337.50', currencyCode: 'GBP' },
            subtotalAmount: { amount: '337.50', currencyCode: 'GBP' },
          },
        })
      }
      return { cart: payload(null) }
    })
    const loaded = await loadRetailBasket(env, cartId, fetchImpl, async () => ({
      signedIn: true,
      accessToken: 'server-token',
      companyLocationId: locationId,
    }))
    expect(identities).toEqual([{ countryCode: 'GB', customerAccessToken: 'server-token', companyLocationId: locationId }])
    expect(loaded.identityConfirmed).toBe(true)
    expect(loaded.basket?.purchasingLocationId).toBe(locationId)
    expect(loaded.basket?.lines[0]?.unitPrice.amount).toBe('337.50')
  })

  it('opens checkout from a fresh cart query and forwards the buyer address', async () => {
    const locationId = 'gid://shopify/CompanyLocation/45186023754'
    const mutationUrl = 'https://ikona-development.myshopify.com/cart/c/mutation-url'
    const queryUrl = 'https://ikona-development.myshopify.com/cart/c/query-url'
    const buyerAddresses: string[] = []
    const professional = {
      ...payload(null, locationId),
      cost: {
        subtotalAmount: { amount: '337.50', currencyCode: 'GBP' },
        totalAmount: { amount: '337.50', currencyCode: 'GBP' },
        totalTaxAmount: null,
      },
    }
    const fetchImpl = (async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as { query: string }
      const headers = new Headers(init?.headers)
      const buyer = headers.get('Shopify-Storefront-Buyer-IP')
      if (buyer) buyerAddresses.push(buyer)
      const data = body.query.includes('cartBuyerIdentityUpdate')
        ? mutation({ ...professional, checkoutUrl: mutationUrl })
        : { cart: { ...professional, checkoutUrl: queryUrl } }
      return new Response(JSON.stringify({ data }), { status: 200, headers: { 'content-type': 'application/json' } })
    }) as typeof fetch
    const checkout = await prepareRetailCheckout(env, cartId, fetchImpl, async () => ({
      signedIn: true,
      accessToken: 'server-token',
      companyLocationId: locationId,
    }), '203.0.113.10')
    expect(checkout.url).toBe(queryUrl)
    expect(checkout.result.basket?.purchasingLocationId).toBe(locationId)
    expect(checkout.result.basket?.subtotal.amount).toBe('337.50')
    expect(checkout.result.basket?.lines).toHaveLength(1)
    expect(buyerAddresses).toContain('203.0.113.10')
  })

  it('keeps checkout closed when the fresh cart query loses the company location', async () => {
    const locationId = 'gid://shopify/CompanyLocation/45186023754'
    let cartReads = 0
    const fetchImpl = cartFetch((query) => {
      if (query.includes('cartBuyerIdentityUpdate')) {
        return mutation(payload(null, locationId))
      }
      cartReads += 1
      return { cart: cartReads === 1 ? payload(null) : payload(null) }
    })
    const checkout = await prepareRetailCheckout(env, cartId, fetchImpl, async () => ({
      signedIn: true,
      accessToken: 'server-token',
      companyLocationId: locationId,
    }))
    expect(checkout.url).toBeNull()
    expect(checkout.result.identityConfirmed).toBe(false)
    expect(checkout.result.basket?.checkoutUrl).toBe('')
  })

  it('reads the cart again when the identity mutation returns the professional price before the company', async () => {
    const locationId = 'gid://shopify/CompanyLocation/45186023754'
    let reads = 0
    const fetchImpl = cartFetch((query) => {
      if (query.includes('cartBuyerIdentityUpdate')) {
        return mutation(payload(null))
      }
      reads += 1
      return { cart: reads === 1 ? payload(null) : payload(null, locationId) }
    })
    const loaded = await loadRetailBasket(env, cartId, fetchImpl, async () => ({
      signedIn: true,
      accessToken: 'server-token',
      companyLocationId: locationId,
    }))
    expect(reads).toBe(2)
    expect(loaded.identityConfirmed).toBe(true)
    expect(loaded.basket?.purchasingLocationId).toBe(locationId)
    expect(loaded.unavailableMessage).toBeNull()
  })

  it('keeps checkout closed when Shopify rejects the buyer identity', async () => {
    const locationId = 'gid://shopify/CompanyLocation/45186023754'
    let reads = 0
    const fetchImpl = cartFetch((query) => {
      if (query.includes('cartBuyerIdentityUpdate')) {
        return mutation(payload(null, locationId), ['Buyer cannot purchase for this company location.'])
      }
      reads += 1
      return { cart: payload(null, locationId) }
    })
    const loaded = await loadRetailBasket(env, cartId, fetchImpl, async () => ({
      signedIn: true,
      accessToken: 'server-token',
      companyLocationId: locationId,
    }))
    expect(reads).toBe(1)
    expect(loaded.identityConfirmed).toBe(false)
    expect(loaded.basket?.checkoutUrl).toBe('')
    expect(loaded.unavailableMessage).toContain('paused')
  })

  it('keeps the lines and blocks checkout when Shopify does not confirm the identity', async () => {
    const fetchImpl = cartFetch((query) => {
      if (query.includes('cartBuyerIdentityUpdate')) {
        return mutation(payload('gid://shopify/Customer/1', 'gid://shopify/CompanyLocation/1'), ['Customer is invalid'])
      }
      return { cart: payload('gid://shopify/Customer/1') }
    })
    const checkout = await prepareRetailCheckout(env, cartId, fetchImpl, async () => GUEST_AUDIENCE)
    expect(checkout.url).toBeNull()
    expect(checkout.result.identityConfirmed).toBe(false)
    expect(checkout.result.basket?.lines).toHaveLength(1)
    expect(checkout.result.basket?.subtotal.amount).toBe('375.00')
    expect(checkout.result.unavailableMessage).toContain('still saved')
    expect(basketResponseDisposition(checkout.result)).toBe('publish')
  })

  it('does not use a retired session and serialises identity updates', async () => {
    retireRetailSession('retired-session')
    let called = false
    const retired = await resolveRetailAudience({
      env: { ...env, NUXT_SHOPIFY_CUSTOMER_CLIENT_ID: 'customer-client', NUXT_SHOPIFY_SESSION_KEY: '0123456789abcdef0123456789abcdef' },
      siteUrl: 'https://localhost:3000',
      cookies: { session: 'retired-session' },
      fetchImpl: async () => {
        called = true
        return new Response('{}')
      },
    })
    expect(called).toBe(false)
    expect(retired.audience).toEqual(GUEST_AUDIENCE)

    let customer: string | null = 'gid://shopify/Customer/1'
    let updates = 0
    let updating = false
    let overlapped = false
    const fetchImpl = cartFetch(async (query) => {
      if (query.includes('cartBuyerIdentityUpdate')) {
        if (updating) overlapped = true
        updating = true
        updates += 1
        await new Promise(resolve => setTimeout(resolve, 30))
        updating = false
        customer = null
        return mutation(payload(null))
      }
      if (query.includes('cartLinesUpdate')) {
        return { cartLinesUpdate: { cart: payload(customer), userErrors: [], warnings: [] } }
      }
      return { cart: payload(customer) }
    })
    const guest = async () => GUEST_AUDIENCE
    const [first, changed] = await Promise.all([
      prepareRetailCheckout(env, cartId, fetchImpl, guest),
      changeRetailBasketLine(env, cartId, basketLineKey('gid://shopify/CartLine/1'), 2, fetchImpl, guest),
    ])
    expect(updates).toBe(2)
    expect(overlapped).toBe(false)
    expect(first.url).toMatch(/^https:\/\//)
    expect(changed.basket?.lines[0]?.quantity).toBe(1)
    expect(changed.identityConfirmed).toBe(true)
  })

  it('keeps a guest basket and its delivery details when nobody is signing out', async () => {
    const queries: string[] = []
    const fetchImpl = cartFetch((query) => {
      queries.push(query)
      if (query.includes('cartBuyerIdentityUpdate')) {
        return mutation(payload(null))
      }
      return { cart: payload(null) }
    })
    const result = await loadRetailBasket(env, cartId, fetchImpl, async () => GUEST_AUDIENCE)
    expect(result.cartId).toBe(cartId)
    expect(queries.some(query => query.includes('cartCreate') || query.includes('cartDeliveryAddressesUpdate'))).toBe(false)
  })

  it('gives the next signed-in customer their own location after a professional sign-out', async () => {
    const previous = 'gid://shopify/CompanyLocation/45186023754'
    const next = 'gid://shopify/CompanyLocation/45099090250'
    const anonymousId = 'gid://shopify/Cart/anonymous-copy'
    const identities: unknown[] = []
    let switched = false
    const fetchImpl = cartFetch((query, variables) => {
      if (query.includes('cartBuyerIdentityUpdate')) {
        identities.push(variables?.buyerIdentity)
        const location = typeof variables?.buyerIdentity === 'object' && variables.buyerIdentity && 'companyLocationId' in variables.buyerIdentity
          ? variables.buyerIdentity.companyLocationId
          : null
        switched = location === next
        return mutation({ ...payload(null, typeof location === 'string' ? location : null), id: String(variables?.cartId ?? cartId) })
      }
      if (query.includes('cartCreate')) {
        return { cartCreate: { cart: { ...payload(null), id: anonymousId }, userErrors: [], warnings: [] } }
      }
      if (query.includes('CartResidue')) {
        return { cart: { buyerIdentity: { email: null, phone: null, purchasingCompany: null }, delivery: { addresses: [] } } }
      }
      if (query.includes('cartDeliveryAddressesUpdate')) {
        return { cartDeliveryAddressesUpdate: { cart: { id: cartId }, userErrors: [], warnings: [] } }
      }
      const id = variables?.cartId
      if (id === anonymousId) {
        return { cart: { ...payload(null, switched ? next : null), id: anonymousId } }
      }
      return { cart: payload(null, previous) }
    })
    const released = await loadRetailBasket(env, cartId, fetchImpl, async () => ({ signedIn: false, accessToken: null, releaseCustomer: true }))
    expect(released.cartId).toBe(anonymousId)
    expect(released.basket?.purchasingLocationId).toBeNull()
    const checkout = await prepareRetailCheckout(env, released.cartId, fetchImpl, async () => ({
      signedIn: true,
      accessToken: 'next-token',
      companyLocationId: next,
    }), '203.0.113.20')
    expect(identities.at(-1)).toEqual({ countryCode: 'GB', customerAccessToken: 'next-token', companyLocationId: next })
    expect(JSON.stringify(identities)).not.toContain(previous)
    expect(checkout.url).toMatch(/^https:\/\/ikona-development\.myshopify\.com\//)
    expect(checkout.result.basket?.purchasingLocationId).toBe(next)
  })

  it('copies merchandise into an anonymous cart without the previous customer or address', async () => {
    const calls: { query: string, variables?: Record<string, unknown> }[] = []
    const fetchImpl = cartFetch((query, variables) => {
      calls.push({ query, variables })
      if (query.includes('cartCreate')) {
        return { cartCreate: { cart: { ...payload(null), id: 'gid://shopify/Cart/anonymous-copy' }, userErrors: [], warnings: [] } }
      }
      if (query.includes('CartResidue')) {
        return { cart: { buyerIdentity: { email: null, phone: null, purchasingCompany: null }, delivery: { addresses: [] } } }
      }
      if (query.includes('cartDeliveryAddressesUpdate')) {
        return { cartDeliveryAddressesUpdate: { cart: { id: cartId }, userErrors: [], warnings: [] } }
      }
      if (query.includes('cartBuyerIdentityUpdate')) {
        return mutation(payload(null))
      }
      return { cart: payload('gid://shopify/Customer/5770', 'gid://shopify/CompanyLocation/1') }
    })
    const released = await loadRetailBasket(env, cartId, fetchImpl, async () => ({ signedIn: false, accessToken: null, releaseCustomer: true }))
    expect(released.cartId).toBe('gid://shopify/Cart/anonymous-copy')
    expect(released.identityConfirmed).toBe(true)
    expect(released.basket?.purchasingLocationId).toBeNull()
    expect(released.basket?.lines[0]?.quantity).toBe(1)
    const create = calls.find(call => call.query.includes('cartCreate'))
    expect(create?.variables).toEqual({
      input: {
        buyerIdentity: { countryCode: 'GB', customerAccessToken: null, companyLocationId: null },
        lines: [{ merchandiseId: 'gid://shopify/ProductVariant/1', quantity: 1 }],
      },
    })
    expect(JSON.stringify(create?.variables)).not.toContain('Test Lane')
    expect(JSON.stringify(create?.variables)).not.toContain('email')
  })

  it('does not adopt an anonymous copy that still has a delivery address', async () => {
    const fetchImpl = cartFetch((query) => {
      if (query.includes('cartCreate')) {
        return { cartCreate: { cart: { ...payload(null), id: 'gid://shopify/Cart/anonymous-copy' }, userErrors: [], warnings: [] } }
      }
      if (query.includes('CartResidue')) {
        return { cart: { buyerIdentity: { email: null, phone: null, purchasingCompany: null }, delivery: { addresses: [{ id: 'gid://shopify/CartSelectableAddress/1' }] } } }
      }
      if (query.includes('cartDeliveryAddressesUpdate')) {
        return { cartDeliveryAddressesUpdate: { cart: { id: cartId }, userErrors: [], warnings: [] } }
      }
      if (query.includes('cartBuyerIdentityUpdate')) {
        return mutation(payload(null))
      }
      return { cart: payload('gid://shopify/Customer/5770') }
    })
    const released = await loadRetailBasket(env, cartId, fetchImpl, async () => ({ signedIn: false, accessToken: null, releaseCustomer: true }))
    expect(released.cartId).toBe(cartId)
    expect(released.identityConfirmed).toBe(false)
    expect(released.basket?.checkoutUrl).toBe('')
    expect(released.basket?.lines).toHaveLength(1)
  })
})

function payload(customerId: string | null, locationId: string | null = null): CartPayload {
  return {
    id: cartId,
    checkoutUrl: 'https://ikona-development.myshopify.com/cart/c/secret',
    totalQuantity: 1,
    buyerIdentity: {
      countryCode: 'GB',
      customer: customerId ? { id: customerId } : null,
      purchasingCompany: locationId ? { location: { id: locationId } } : null,
    },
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
          totalAmount: { amount: '375.00', currencyCode: 'GBP' },
        },
        merchandise: {
          id: 'gid://shopify/ProductVariant/1',
          sku: 'IK-GW-20-001',
          availableForSale: true,
          quantityAvailable: 10,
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
  }
}

function mutation(cart: CartPayload, userErrors: string[] = []) {
  return {
    cartBuyerIdentityUpdate: {
      cart,
      userErrors: userErrors.map(message => ({ message, field: ['buyerIdentity'], code: 'INVALID' })),
      warnings: [],
    },
  }
}

function cartFetch(handle: (query: string, variables?: Record<string, unknown>) => unknown | Promise<unknown>): typeof fetch {
  return (async (_url: string, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body)) as { query: string, variables?: Record<string, unknown> }
    const data = await handle(body.query, body.variables)
    return new Response(JSON.stringify({ data }), { status: 200, headers: { 'content-type': 'application/json' } })
  }) as typeof fetch
}
