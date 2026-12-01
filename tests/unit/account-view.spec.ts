import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  addressGid,
  addressVariables,
  jsonHasSecret,
  readAccount,
  readAddressInput,
  readOrder,
  readProfileUpdate,
} from '../../shared/shopify/account-view'

const account = {
  customer: {
    firstName: null,
    lastName: null,
    emailAddress: { emailAddress: 'hello@ikonahair.com' },
    phoneNumber: null,
    defaultAddress: null,
    addresses: { pageInfo: { hasNextPage: false }, nodes: [] },
    orders: { pageInfo: { hasNextPage: false }, nodes: [] },
  },
}

describe('customer account view', () => {
  it('shows an empty account without a customer identifier', () => {
    const view = readAccount(account)
    expect(view).toMatchObject({
      heading: 'hello@ikonahair.com',
      firstName: '',
      lastName: '',
      email: 'hello@ikonahair.com',
      phone: null,
      orderCount: 0,
      latestOrder: null,
      addressCount: 0,
      defaultAddress: null,
    })
    expect(jsonHasSecret(view)).toBe(false)
  })

  it('keeps a name change to the fields Shopify accepts', () => {
    const parsed = readProfileUpdate({
      firstName: 'Test',
      lastName: 'Customer',
      email: 'other@example.com',
      phone: '+447700900000',
      customerId: 'gid://shopify/Customer/987654321',
      accessToken: 'shpca_secret',
      companyLocationId: 'gid://shopify/CompanyLocation/1',
    })
    expect(parsed).toEqual({ firstName: 'Test', lastName: 'Customer' })
    expect(jsonHasSecret(parsed)).toBe(false)
    expect(readProfileUpdate({ firstName: '', lastName: '' })).toEqual({ firstName: '', lastName: '' })
  })

  it('accepts an owned address and rejects another customer’s address', () => {
    const input = readAddressInput({
      firstName: 'Test',
      lastName: 'Customer',
      address1: '1 Test Lane',
      address2: '',
      city: 'London',
      zoneCode: '',
      zip: 'SW1A 1AA',
      countryCode: 'gb',
      phone: '07700 900123',
      defaultAddress: true,
    })
    expect(input).toMatchObject({ countryCode: 'GB', phoneNumber: '+447700900123', defaultAddress: true })
    expect('ok' in input).toBe(false)
    if ('ok' in input) {
      return
    }
    expect(Object.keys(addressVariables(input).address)).toEqual(['firstName', 'lastName', 'address1', 'address2', 'city', 'zoneCode', 'zip', 'countryCode', 'phoneNumber'])
    expect(addressGid('55', [{ id: '55' }])).toBe('gid://shopify/CustomerAddress/55')
    expect(addressGid('56', [{ id: '55' }])).toBeNull()
    expect(addressGid('gid://shopify/CustomerAddress/55', [{ id: '55' }])).toBeNull()
  })

  it('renders an order for the requested customer and drops a different order', () => {
    const data = {
      order: {
        id: 'gid://shopify/Order/1001',
        name: '#1001',
        processedAt: '2026-12-01T12:00:00.000Z',
        financialStatus: 'PAID',
        fulfillmentStatus: 'UNFULFILLED',
        totalPrice: { amount: '375.00', currencyCode: 'GBP' },
        subtotal: { amount: '375.00', currencyCode: 'GBP' },
        totalShipping: { amount: '0.00', currencyCode: 'GBP' },
        totalTax: null,
        shippingAddress: {
          firstName: 'Test',
          lastName: 'Customer',
          address1: '1 Test Lane',
          city: 'London',
          zip: 'SW1A 1AA',
          countryCode: 'GB',
        },
        lineItems: {
          pageInfo: { hasNextPage: false },
          nodes: [{
            id: 'gid://shopify/LineItem/9',
            title: 'IKONA Genius Weft',
            name: 'IKONA Genius Weft',
            quantity: 1,
            variantTitle: 'Espresso / 20"',
            variantOptions: [
              { name: 'Shade', value: 'Espresso' },
              { name: 'Length', value: '20"' },
            ],
            totalPrice: { amount: '375.00', currencyCode: 'GBP' },
          }],
        },
        fulfillments: {
          pageInfo: { hasNextPage: false },
          nodes: [{
            status: 'SUCCESS',
            latestShipmentStatus: 'IN_TRANSIT',
            estimatedDeliveryAt: null,
            trackingInformation: [{ company: 'Royal Mail', number: 'RA123', url: 'https://example.com/track' }],
          }],
        },
      },
    }
    const order = readOrder(data, '1001')
    expect(order).toMatchObject({
      id: '1001',
      name: '#1001',
      status: 'Paid · Not yet fulfilled',
      total: '£375.00',
      currencyCode: 'GBP',
      lines: [{ title: 'IKONA Genius Weft', shade: 'Espresso', length: '20"', quantity: 1, total: '£375.00' }],
      delivery: ['Test Customer', '1 Test Lane', 'London', 'SW1A 1AA', 'United Kingdom'],
      fulfilment: [{ status: 'Dispatched', tracking: 'Royal Mail RA123', trackingUrl: 'https://example.com/track' }],
    })
    expect(readOrder(data, '1002')).toBeNull()
    expect(jsonHasSecret(order)).toBe(false)
    expect(JSON.stringify(order)).not.toContain('gid://')
  })

  it('names the header account control from the session', () => {
    const header = readFileSync('app/components/SiteHeader.vue', 'utf8')
    expect(header).toContain("signedIn.value ? '/account'")
    expect(header).toContain("signedIn.value ? 'My account' : 'Sign in'")
    expect(header).not.toContain('Sign out')
    expect(header).not.toContain("'/account/logout'")
  })
})
