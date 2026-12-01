import { formatGbp } from '../design/price.ts'

const ORDER_ID = /^gid:\/\/shopify\/Order\/([1-9]\d{0,18})$/
const ADDRESS_ID = /^gid:\/\/shopify\/CustomerAddress\/([1-9]\d{0,18})$/
const LINE_ID = /^gid:\/\/shopify\/LineItem\/([1-9]\d{0,18})$/
const PUBLIC_ID = /^[1-9]\d{0,18}$/
const COUNTRY = /^[A-Z]{2}$/
const CURSOR = /^[A-Za-z0-9+/_=-]{1,400}$/

const FINANCIAL: Record<string, string> = {
  AUTHORIZED: 'Authorised',
  EXPIRED: 'Expired',
  PAID: 'Paid',
  PARTIALLY_PAID: 'Partially paid',
  PARTIALLY_REFUNDED: 'Partially refunded',
  PENDING: 'Payment pending',
  REFUNDED: 'Refunded',
  VOIDED: 'Voided',
}

const PREPARING = new Set(['', 'UNFULFILLED', 'OPEN', 'PENDING_FULFILLMENT', 'SCHEDULED', 'IN_PROGRESS'])
const PAYMENT_SETTLED = new Set(['REFUNDED', 'PARTIALLY_REFUNDED', 'VOIDED'])

interface ShipmentSignal {
  fulfillment: string | null
  shipment: string | null
}

export interface PublicMoney {
  amount: string
  currencyCode: string
}

export interface PublicOrderSummary {
  id: string
  name: string
  date: string
  status: string
  total: string
  currencyCode: string
}

export interface PublicOrderLine {
  id: string
  title: string
  shade: string | null
  length: string | null
  quantity: number
  total: string | null
  currencyCode: string | null
}

export interface PublicFulfilment {
  status: string
  detail: string | null
  tracking: string | null
  trackingUrl: string | null
}

export interface PublicOrder extends PublicOrderSummary {
  subtotal: string | null
  shipping: string | null
  tax: string | null
  lines: PublicOrderLine[]
  linesTruncated: boolean
  delivery: string[]
  fulfilment: PublicFulfilment[]
  fulfilmentTruncated: boolean
}

export interface PublicAddress {
  id: string
  lines: string[]
  default: boolean
  firstName: string
  lastName: string
  address1: string
  address2: string
  city: string
  zoneCode: string
  zip: string
  countryCode: string
  phone: string | null
}

export interface PublicAccount {
  heading: string
  firstName: string
  lastName: string
  email: string | null
  phone: string | null
  orderCount: number
  ordersHaveMore: boolean
  latestOrder: PublicOrderSummary | null
  addressCount: number
  addressesHaveMore: boolean
  defaultAddress: PublicAddress | null
}

export interface PublicOrderPage {
  orders: PublicOrderSummary[]
  hasMore: boolean
  cursor: string | null
}

export interface PublicAddressPage {
  addresses: PublicAddress[]
  hasMore: boolean
}

export interface AddressInput {
  firstName: string
  lastName: string
  address1: string
  address2: string
  city: string
  zoneCode: string
  zip: string
  countryCode: string
  phoneNumber: string | null
  defaultAddress: boolean
}

export interface FieldFailure {
  ok: false
  fields: Record<string, string>
}

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' ? value as Record<string, unknown> : null
}

function text(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

function clean(value: unknown, max: number): string | undefined {
  if (typeof value !== 'string') {
    return undefined
  }
  const trimmed = value.trim().replace(/\s+/g, ' ')
  if (trimmed.length > max || [...trimmed].some(character => character.charCodeAt(0) < 32 || character === '<' || character === '>')) {
    return undefined
  }
  return trimmed
}

function shopifyNumber(id: unknown, pattern: RegExp): string | null {
  const value = text(id)
  return value ? pattern.exec(value)?.[1] ?? null : null
}

function money(value: unknown): PublicMoney | null {
  const source = record(value)
  const amount = text(source?.amount)
  const currencyCode = text(source?.currencyCode)
  if (!amount || !/^\d+\.\d{2}$/.test(amount) || !currencyCode || !/^[A-Z]{3}$/.test(currencyCode)) {
    return null
  }
  return { amount, currencyCode }
}

export function moneyLabel(value: PublicMoney | null): string {
  if (!value) {
    return 'Total unavailable'
  }
  if (value.currencyCode === 'GBP') {
    return formatGbp(value.amount) ?? value.amount
  }
  return value.amount
}

export function displayAmount(amount: string | null, currencyCode: string | null): string {
  if (!amount) {
    return ''
  }
  if (!currencyCode || currencyCode === 'GBP') {
    return amount
  }
  return `${amount} ${currencyCode}`
}

export function orderReference(name: string | null, id: string): string {
  const value = name?.trim() ?? ''
  if (/^order\s+#/i.test(value)) {
    return value.replace(/^order/i, 'Order')
  }
  const number = value.replace(/^#/, '')
  if (number === id || /^[1-9]\d{0,18}$/.test(number)) {
    return `Order #${number}`
  }
  return value ? `Order ${value}` : `Order #${id}`
}

function statusLabel(code: unknown, labels: Record<string, string>): string | null {
  const value = text(code)
  if (!value) {
    return null
  }
  return labels[value] ?? null
}

function shipmentSignals(source: Record<string, unknown>): ShipmentSignal[] {
  const connection = record(source.fulfillments)
  const nodes = Array.isArray(connection?.nodes) ? connection.nodes : []
  return nodes.flatMap((node) => {
    const item = record(node)
    if (!item) {
      return []
    }
    return [{ fulfillment: text(item.status), shipment: text(item.latestShipmentStatus) }]
  })
}

function deliveryLabel(fulfilmentCode: string, shipments: ShipmentSignal[]): string | null {
  const shipmentCodes = shipments.flatMap(item => item.shipment ? [item.shipment] : [])
  const fulfillmentCodes = shipments.flatMap(item => item.fulfillment ? [item.fulfillment] : [])
  if (fulfilmentCode === 'PARTIALLY_FULFILLED') {
    return 'Partially fulfilled'
  }
  if (shipmentCodes.includes('DELIVERED') && (fulfilmentCode === 'FULFILLED' || fulfilmentCode === '')) {
    return 'Delivered'
  }
  if (shipmentCodes.some(code => code === 'IN_TRANSIT' || code === 'OUT_FOR_DELIVERY') || fulfillmentCodes.includes('SUCCESS')) {
    return 'Dispatched'
  }
  if (fulfilmentCode === 'ON_HOLD') {
    return 'On hold'
  }
  if (fulfilmentCode === 'READY_FOR_PICKUP' || shipmentCodes.includes('READY_FOR_PICKUP')) {
    return 'Ready for pickup'
  }
  if (shipmentCodes.includes('ATTEMPTED_DELIVERY')) {
    return 'Delivery attempted'
  }
  if (fulfilmentCode === 'CANCELLED' || fulfillmentCodes.includes('CANCELLED') || fulfilmentCode === 'RESTOCKED') {
    return 'Cancelled'
  }
  if (fulfilmentCode === 'ERROR' || fulfilmentCode === 'FAILURE' || fulfillmentCodes.includes('ERROR') || fulfillmentCodes.includes('FAILURE') || shipmentCodes.includes('FAILURE')) {
    return 'Delivery problem'
  }
  if (shipmentCodes.some(code => code === 'CONFIRMED' || code === 'LABEL_PRINTED' || code === 'LABEL_PURCHASED')) {
    return 'Preparing your order'
  }
  return null
}

export function orderStatus(financial: unknown, fulfilment: unknown, shipments: ShipmentSignal[] = []): string {
  const paymentCode = text(financial)
  const payment = statusLabel(financial, FINANCIAL)
  const fulfilmentCode = text(fulfilment) ?? ''
  const delivery = deliveryLabel(fulfilmentCode, shipments)
  if (paymentCode && PAYMENT_SETTLED.has(paymentCode)) {
    return delivery ? `${payment} · ${delivery}` : (payment ?? 'Status unavailable')
  }
  if (paymentCode === 'PAID' && PREPARING.has(fulfilmentCode) && !delivery) {
    return 'Preparing your order'
  }
  if (payment && delivery) {
    return `${payment} · ${delivery}`
  }
  return payment ?? delivery ?? 'Status unavailable'
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/London',
})

export function accountDate(value: unknown): string {
  const raw = text(value)
  if (!raw) {
    return 'Date unavailable'
  }
  const parsed = new Date(raw)
  if (Number.isNaN(parsed.getTime())) {
    return 'Date unavailable'
  }
  return dateFormat.format(parsed)
}

function optionValue(options: unknown, name: string): string | null {
  if (!Array.isArray(options)) {
    return null
  }
  for (const option of options) {
    const source = record(option)
    if (text(source?.name)?.toLowerCase() === name && text(source?.value)) {
      return text(source?.value)
    }
  }
  return null
}

function summary(source: Record<string, unknown> | null): PublicOrderSummary | null {
  if (!source) {
    return null
  }
  const id = shopifyNumber(source.id, ORDER_ID)
  const priced = money(source.totalPrice)
  if (!id || !priced) {
    return null
  }
  return {
    id,
    name: orderReference(text(source.name), id),
    date: accountDate(source.processedAt),
    status: orderStatus(source.financialStatus, source.fulfillmentStatus, shipmentSignals(source)),
    total: moneyLabel(priced),
    currencyCode: priced.currencyCode,
  }
}

function countryName(code: string): string {
  return code === 'GB' ? 'United Kingdom' : code
}

function postalLines(source: Record<string, unknown>): string[] {
  const firstName = text(source.firstName) ?? ''
  const lastName = text(source.lastName) ?? ''
  const countryCode = text(source.countryCode) ?? ''
  return [
    [firstName, lastName].filter(Boolean).join(' '),
    text(source.address1) ?? '',
    text(source.address2) ?? '',
    text(source.city) ?? '',
    text(source.zoneCode) ?? '',
    text(source.zip) ?? '',
    countryCode ? countryName(countryCode) : '',
    text(source.phoneNumber) ?? '',
  ].filter(line => line.length > 0)
}

function addressFrom(source: Record<string, unknown> | null, selectedId: string | null): PublicAddress | null {
  if (!source) {
    return null
  }
  const id = shopifyNumber(source.id, ADDRESS_ID)
  const address1 = text(source.address1) ?? ''
  const countryCode = text(source.countryCode) ?? ''
  if (!id || !address1 || !COUNTRY.test(countryCode)) {
    return null
  }
  return {
    id,
    lines: postalLines(source),
    default: selectedId === id,
    firstName: text(source.firstName) ?? '',
    lastName: text(source.lastName) ?? '',
    address1,
    address2: text(source.address2) ?? '',
    city: text(source.city) ?? '',
    zoneCode: text(source.zoneCode) ?? '',
    zip: text(source.zip) ?? '',
    countryCode,
    phone: text(source.phoneNumber),
  }
}

function defaultId(customer: Record<string, unknown>): string | null {
  return shopifyNumber(record(customer.defaultAddress)?.id, ADDRESS_ID)
}

export function readAccount(data: unknown): PublicAccount | null {
  const customer = record(record(data)?.customer)
  if (!customer) {
    return null
  }
  const firstName = text(customer.firstName) ?? ''
  const lastName = text(customer.lastName) ?? ''
  const email = text(record(customer.emailAddress)?.emailAddress)
  const phone = text(record(customer.phoneNumber)?.phoneNumber)
  const name = [firstName, lastName].filter(Boolean).join(' ')
  const orders = record(customer.orders)
  const addresses = record(customer.addresses)
  const orderNodes = Array.isArray(orders?.nodes) ? orders.nodes : []
  const addressNodes = Array.isArray(addresses?.nodes) ? addresses.nodes : []
  return {
    heading: name || email || 'My account',
    firstName,
    lastName,
    email,
    phone,
    orderCount: orderNodes.length,
    ordersHaveMore: record(orders?.pageInfo)?.hasNextPage === true,
    latestOrder: summary(record(orderNodes[0])),
    addressCount: addressNodes.length,
    addressesHaveMore: record(addresses?.pageInfo)?.hasNextPage === true,
    defaultAddress: addressFrom(record(customer.defaultAddress), defaultId(customer)),
  }
}

export function readOrderPage(data: unknown): PublicOrderPage | null {
  const orders = record(record(record(data)?.customer)?.orders)
  if (!orders || !Array.isArray(orders.nodes)) {
    return null
  }
  const page = record(orders.pageInfo)
  const cursor = text(page?.endCursor)
  return {
    orders: orders.nodes.map(node => summary(record(node))).filter((order): order is PublicOrderSummary => order !== null),
    hasMore: page?.hasNextPage === true,
    cursor: cursor && CURSOR.test(cursor) ? cursor : null,
  }
}

export function readOrder(data: unknown, requestedId: string): PublicOrder | null {
  const source = record(record(data)?.order)
  const listed = summary(source)
  if (!source || !listed || listed.id !== requestedId) {
    return null
  }
  const subtotal = money(source.subtotal)
  const shipping = money(source.totalShipping)
  const tax = money(source.totalTax)
  const lineConnection = record(source.lineItems)
  const lines = Array.isArray(lineConnection?.nodes) ? lineConnection.nodes : []
  const fulfilmentConnection = record(source.fulfillments)
  const fulfilments = Array.isArray(fulfilmentConnection?.nodes) ? fulfilmentConnection.nodes : []
  const shippingAddress = record(source.shippingAddress)
  return {
    ...listed,
    subtotal: subtotal ? moneyLabel(subtotal) : null,
    shipping: shipping ? moneyLabel(shipping) : null,
    tax: tax ? moneyLabel(tax) : null,
    lines: lines.map((node, index) => lineFrom(record(node), index)).filter((line): line is PublicOrderLine => line !== null),
    linesTruncated: record(lineConnection?.pageInfo)?.hasNextPage === true,
    delivery: shippingAddress ? postalLines(shippingAddress) : [],
    fulfilment: fulfilments.map(node => fulfilmentFrom(record(node))).filter((item): item is PublicFulfilment => item !== null),
    fulfilmentTruncated: record(fulfilmentConnection?.pageInfo)?.hasNextPage === true,
  }
}

function lineFrom(source: Record<string, unknown> | null, index: number): PublicOrderLine | null {
  if (!source || !Number.isInteger(source.quantity) || Number(source.quantity) < 1) {
    return null
  }
  const priced = money(source.totalPrice)
  const shade = optionValue(source.variantOptions, 'shade')
  const length = optionValue(source.variantOptions, 'length')
  return {
    id: shopifyNumber(source.id, LINE_ID) ?? `line-${index + 1}`,
    title: text(source.title) || text(source.name) || 'Product',
    shade,
    length,
    quantity: Number(source.quantity),
    total: priced ? moneyLabel(priced) : null,
    currencyCode: priced?.currencyCode ?? null,
  }
}

function fulfilmentFrom(source: Record<string, unknown> | null): PublicFulfilment | null {
  if (!source) {
    return null
  }
  const fulfillmentStatus = text(source.status)
  const shipmentStatus = text(source.latestShipmentStatus)
  const status = deliveryLabel('', [{ fulfillment: fulfillmentStatus, shipment: shipmentStatus }])
  if (!status) {
    return null
  }
  const estimate = text(source.estimatedDeliveryAt) ? accountDate(source.estimatedDeliveryAt) : null
  const tracking = Array.isArray(source.trackingInformation) ? source.trackingInformation : []
  const first = record(tracking[0])
  const company = text(first?.company)
  const number = text(first?.number)
  const url = text(first?.url)
  const movement = shipmentStatus === 'IN_TRANSIT'
    ? 'In transit'
    : shipmentStatus === 'OUT_FOR_DELIVERY'
      ? 'Out for delivery'
      : shipmentStatus === 'ATTEMPTED_DELIVERY'
        ? 'Delivery attempted'
        : null
  const detail = [movement && movement !== status ? movement : null, estimate ? `Estimated delivery ${estimate}` : null].filter(Boolean).join(' · ')
  return {
    status,
    detail: detail || null,
    tracking: [company, number].filter(Boolean).join(' ') || null,
    trackingUrl: url && /^https:\/\//.test(url) ? url : null,
  }
}

export function readAddressPage(data: unknown): PublicAddressPage | null {
  const customer = record(record(data)?.customer)
  const addresses = record(customer?.addresses)
  if (!customer || !addresses || !Array.isArray(addresses.nodes)) {
    return null
  }
  const chosen = defaultId(customer)
  return {
    addresses: addresses.nodes.map(node => addressFrom(record(node), chosen)).filter((address): address is PublicAddress => address !== null),
    hasMore: record(addresses.pageInfo)?.hasNextPage === true,
  }
}

export function resourceNumber(id: unknown, kind: 'Order' | 'CustomerAddress'): string | null {
  return shopifyNumber(id, kind === 'Order' ? ORDER_ID : ADDRESS_ID)
}

export function orderGid(id: string): string | null {
  return PUBLIC_ID.test(id) ? `gid://shopify/Order/${id}` : null
}

export function addressGid(id: string, owned: readonly { id: string }[]): string | null {
  if (!PUBLIC_ID.test(id) || !owned.some(address => address.id === id)) {
    return null
  }
  return `gid://shopify/CustomerAddress/${id}`
}

export function readCursor(value: unknown): string | null {
  if (value === undefined || value === null || value === '') {
    return null
  }
  return typeof value === 'string' && CURSOR.test(value) ? value : null
}

export function readProfileUpdate(body: unknown): { firstName: string, lastName: string } | FieldFailure {
  const source = record(body)
  const firstName = clean(source?.firstName, 50)
  const lastName = clean(source?.lastName, 50)
  const fields: Record<string, string> = {}
  if (firstName === undefined) {
    fields.firstName = 'Enter a first name of up to 50 characters.'
  }
  if (lastName === undefined) {
    fields.lastName = 'Enter a last name of up to 50 characters.'
  }
  if (Object.keys(fields).length > 0 || firstName === undefined || lastName === undefined) {
    return { ok: false, fields }
  }
  return { firstName, lastName }
}

export function readPhone(value: string): string | null | undefined {
  if (!value) {
    return null
  }
  let compact = value.replace(/[\s().-]/g, '')
  if (compact.startsWith('0044')) {
    compact = `+44${compact.slice(4)}`
  }
  if (compact.startsWith('+440')) {
    compact = `+44${compact.slice(4)}`
  }
  if (/^\+[1-9]\d{6,14}$/.test(compact)) {
    return compact
  }
  if (/^0\d{9,10}$/.test(compact)) {
    return `+44${compact.slice(1)}`
  }
  return undefined
}

function optionalLine(value: unknown, max: number, field: string, message: string, fields: Record<string, string>): string {
  if (value === undefined || value === null || value === '') {
    return ''
  }
  const cleaned = clean(value, max)
  if (cleaned === undefined) {
    fields[field] = message
    return ''
  }
  return cleaned
}

export function readAddressInput(body: unknown): AddressInput | FieldFailure {
  const source = record(body)
  const fields: Record<string, string> = {}
  const firstName = optionalLine(source?.firstName, 50, 'firstName', 'Enter a shorter first name.', fields)
  const lastName = optionalLine(source?.lastName, 50, 'lastName', 'Enter a shorter last name.', fields)
  const address1 = optionalLine(source?.address1, 100, 'address1', 'Enter the first line of the address.', fields)
  const address2 = optionalLine(source?.address2, 100, 'address2', 'Enter a shorter second line.', fields)
  const city = optionalLine(source?.city, 80, 'city', 'Enter a town or city.', fields)
  const zoneCode = optionalLine(source?.zoneCode, 10, 'zoneCode', 'Enter a shorter county.', fields)
  const zip = optionalLine(source?.zip, 20, 'zip', 'Enter a postcode.', fields)
  const countryCode = optionalLine(source?.countryCode, 2, 'countryCode', 'Choose a country.', fields).toUpperCase()
  if (!address1 && !fields.address1) {
    fields.address1 = 'Enter the first line of the address.'
  }
  if (!city && !fields.city) {
    fields.city = 'Enter a town or city.'
  }
  if (!zip && !fields.zip) {
    fields.zip = 'Enter a postcode.'
  }
  if (!COUNTRY.test(countryCode) && !fields.countryCode) {
    fields.countryCode = 'Choose a country.'
  }
  const phoneText = optionalLine(source?.phone, 30, 'phone', 'Enter a valid UK telephone number.', fields)
  const phone = fields.phone ? undefined : readPhone(phoneText)
  if (phone === undefined && !fields.phone) {
    fields.phone = 'Enter a valid UK telephone number.'
  }
  if (typeof source?.defaultAddress !== 'boolean') {
    fields.defaultAddress = 'Choose whether this is the default delivery address.'
  }
  if (Object.keys(fields).length > 0 || !address1 || !city || !zip || !COUNTRY.test(countryCode) || phone === undefined || typeof source?.defaultAddress !== 'boolean') {
    return { ok: false, fields }
  }
  return {
    firstName,
    lastName,
    address1,
    address2,
    city,
    zoneCode,
    zip,
    countryCode,
    phoneNumber: phone,
    defaultAddress: source.defaultAddress,
  }
}

export function addressVariables(input: AddressInput): { address: Record<string, string | null>, defaultAddress: boolean } {
  return {
    address: {
      firstName: input.firstName,
      lastName: input.lastName,
      address1: input.address1,
      address2: input.address2,
      city: input.city,
      zoneCode: input.zoneCode,
      zip: input.zip,
      countryCode: input.countryCode,
      phoneNumber: input.phoneNumber,
    },
    defaultAddress: input.defaultAddress,
  }
}

export function publicMutationMessage(message: unknown): string {
  const value = text(message)?.trim() ?? ''
  if (/phone/i.test(value)) {
    return 'Enter a valid UK telephone number.'
  }
  if (/default address cannot be deleted/i.test(value)) {
    return 'This is the default delivery address. Add another address and set it as the default before removing this one.'
  }
  if (!value || value.length > 180 || /gid:\/\/|token|shpat_|shpca_|shopify|api\b/i.test(value)) {
    return 'This change could not be saved. Try again.'
  }
  return value
}

export function mutationFields(errors: unknown): Record<string, string> {
  if (!Array.isArray(errors)) {
    return {}
  }
  const fields: Record<string, string> = {}
  for (const error of errors) {
    const source = record(error)
    const field = Array.isArray(source?.field) ? source.field.at(-1) : source?.field
    const key = text(field) === 'phoneNumber' ? 'phone' : text(field)
    if (key && !fields[key]) {
      fields[key] = publicMutationMessage(source?.message)
    }
  }
  return fields
}

export function jsonHasSecret(value: unknown): boolean {
  const serialised = JSON.stringify(value)
  return serialised.includes('gid://shopify/Customer/')
    || serialised.includes('accessToken')
    || serialised.includes('refreshToken')
    || serialised.includes('shpat_')
    || serialised.includes('shpca_')
}
