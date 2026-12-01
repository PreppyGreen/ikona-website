import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  addressGid,
  addressVariables,
  jsonHasSecret,
  displayAmount,
  orderStatus,
  publicMutationMessage,
  readAccount,
  readAddressInput,
  readOrder,
  readPhone,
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
      name: 'Order #1001',
      status: 'Paid · Dispatched',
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

  it('uses customer order language and keeps other currencies identified', () => {
    expect(orderStatus('PAID', 'UNFULFILLED')).toBe('Preparing your order')
    expect(orderStatus('PAID', 'FULFILLED')).toBe('Paid')
    expect(orderStatus('PAID', 'FULFILLED', [{ fulfillment: 'SUCCESS', shipment: 'DELIVERED' }])).toBe('Paid · Delivered')
    expect(orderStatus('PAID', 'FULFILLED', [{ fulfillment: 'SUCCESS', shipment: 'IN_TRANSIT' }])).toBe('Paid · Dispatched')
    expect(orderStatus('PAID', 'PARTIALLY_FULFILLED')).toBe('Paid · Partially fulfilled')
    expect(orderStatus('REFUNDED', 'UNFULFILLED')).toBe('Refunded')
    expect(orderStatus('PARTIALLY_REFUNDED', 'FULFILLED', [{ fulfillment: 'SUCCESS', shipment: null }])).toBe('Partially refunded · Dispatched')
    expect(orderStatus('VOIDED', null)).toBe('Voided')
    expect(displayAmount('£375.00', 'GBP')).toBe('£375.00')
    expect(displayAmount('10.00', 'USD')).toBe('10.00 USD')
  })

  it('normalises domestic and international UK telephone numbers', () => {
    expect(readPhone('020 7946 0958')).toBe('+442079460958')
    expect(readPhone('+44 (0) 20 7946 0958')).toBe('+442079460958')
    expect(readPhone('0044 7700 900123')).toBe('+447700900123')
    expect(readPhone('')).toBeNull()
    expect(readPhone('12345')).toBeUndefined()
    const rejected = readAddressInput({
      address1: '1 Test Lane',
      city: 'London',
      zip: 'SW1A 1AA',
      countryCode: 'GB',
      phone: '12345',
      defaultAddress: false,
    })
    expect(rejected).toMatchObject({ ok: false, fields: { phone: 'Enter a valid UK telephone number.' } })
  })

  it('explains a rejected telephone number and the last default address in customer language', () => {
    expect(publicMutationMessage('Phone number isn\'t valid.')).toBe('Enter a valid UK telephone number.')
    expect(publicMutationMessage('Customer default address cannot be deleted before setting another default.')).toBe('This is the default delivery address. Add another address and set it as the default before removing this one.')
    expect(publicMutationMessage('Shopify could not save this change.')).toBe('This change could not be saved. Try again.')
    expect(publicMutationMessage('gid://shopify/Customer/1')).toBe('This change could not be saved. Try again.')
  })

  it('keeps a long name and email on the account', () => {
    const view = readAccount({
      customer: {
        ...account.customer,
        firstName: 'Alexandra-Montague',
        lastName: 'Worthington',
        emailAddress: { emailAddress: 'alexandra.montague-worthington@ikonahair.example' },
      },
    })
    expect(view).toMatchObject({
      firstName: 'Alexandra-Montague',
      lastName: 'Worthington',
      email: 'alexandra.montague-worthington@ikonahair.example',
    })
  })

  it('uses customer language and keeps sign out below the section navigation', () => {
    const files = [
      'app/pages/account/index.vue',
      'app/pages/account/orders/index.vue',
      'app/pages/account/orders/[id].vue',
      'app/pages/account/addresses.vue',
      'app/components/account/AccountShell.vue',
      'app/components/account/AccountOrderEmpty.vue',
      'app/components/account/AccountAddressForm.vue',
      'app/components/account/AccountState.vue',
    ].map(file => readFileSync(file, 'utf8')).join('\n')
    expect(files).not.toContain('Shopify')
    expect(files).toContain('>My account<')
    expect(files).toContain('Welcome back,')
    expect(files).toContain('Not provided')
    expect(files).toContain('Save changes')
    expect(files).toContain('Edit details')
    expect(files).toContain('Your orders will appear here once you\'ve placed an order.')
    const shell = readFileSync('app/components/account/AccountShell.vue', 'utf8')
    const nav = shell.slice(shell.indexOf('<nav'), shell.indexOf('</nav>'))
    expect(shell).toContain("label: 'Overview'")
    expect(shell).toContain("label: 'Orders'")
    expect(shell).toContain("label: 'Addresses'")
    expect(nav).toContain('aria-current')
    expect(nav).not.toContain('Sign out')
    expect(shell).toContain('ikona-account-sign-out')
    expect(shell).toContain('is-desktop')
    expect(shell).toContain('is-mobile')
    const review = readFileSync('app/pages/account/review.vue', 'utf8')
    expect(review).toContain("environment !== 'production'")
    expect(review).toContain('data-account-fixture')
    expect(files).not.toContain('"/account/review"')
    expect(readFileSync('app/components/account/AccountOrderLink.vue', 'utf8')).toContain('View order')
    expect(readFileSync('app/pages/account/addresses.vue', 'utf8')).toContain('>Cancel<')
    const css = readFileSync('app/assets/css/main.css', 'utf8')
    expect(css).toContain('max-width: 75rem')
    expect(css).toContain('max-width: 47.5rem')
    expect(css).toContain('overflow-wrap: anywhere')
    expect(css).toContain('overflow-x: clip')
  })

  it('names the header account control from the session', () => {
    const header = readFileSync('app/components/SiteHeader.vue', 'utf8')
    expect(header).toContain("signedIn.value ? '/account'")
    expect(header).toContain("signedIn.value ? 'My account' : 'Sign in'")
    expect(header).not.toContain('Sign out')
    expect(header).not.toContain("'/account/logout'")
  })
})
