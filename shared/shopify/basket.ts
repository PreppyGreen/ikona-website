import { normaliseStoreDomain } from './config.ts'
import { DEVELOPMENT_STORE_DOMAIN } from './catalogue-provision.ts'
import { CART_BUYER_IDENTITY, CART_CREATE, CART_LINES_ADD, CART_LINES_REMOVE, CART_LINES_UPDATE, CART_QUERY } from './documents.ts'
import type { CartMutation, CartPayload, CartUserError, CartWarning, Money, ShopifyImage } from './types.ts'

const SHADE_OPTION = /shade|colour|color/i
const LENGTH_OPTION = /length/i
const STOCK_WARNING = /OUT_OF_STOCK|NOT_ENOUGH_STOCK/

export class BasketStoreError extends Error {
  constructor() {
    super('Refusing to create a basket because the store domain is not the IKONA development store.')
    this.name = 'BasketStoreError'
  }
}

export function assertBasketDevelopmentStore(domain: string | null | undefined): void {
  if (normaliseStoreDomain(domain ?? undefined) !== DEVELOPMENT_STORE_DOMAIN) {
    throw new BasketStoreError()
  }
}

export interface BasketLine {
  id: string
  quantity: number
  merchandiseId: string | null
  availableForSale: boolean | null
  sku: string | null
  productHandle: string | null
  productTitle: string | null
  colour: string | null
  length: string | null
  image: ShopifyImage | null
  shadeHandle: string | null
  shadeSwatchUrl: string | null
  unitPrice: Money | null
  lineTotal: Money
  hairWeightGrams: number | null
  hairWeightTotalGrams: number | null
  quantityAvailable: number | null
  cost: Money
}

export interface BasketDiscount {
  code: string | null
  applicable: boolean | null
  amount: Money | null
}

export interface Basket {
  id: string
  checkoutUrl: string
  totalQuantity: number
  currency: string | null
  countryCode: string | null
  customerId: string | null
  purchasingLocationId: string | null
  subtotal: Money
  total: Money
  tax: Money | null
  discounts: BasketDiscount[]
  lines: BasketLine[]
  unavailable: boolean
  messages: string[]
  warnings: CartWarning[]
}

export interface BasketOutcome {
  basket: Basket | null
  messages: string[]
  warnings: CartWarning[]
  userErrors: string[]
}

export interface CartBuyerIdentity {
  countryCode: 'GB'
  customerAccessToken: string | null
  companyLocationId: string | null
}

export interface PublicBasket {
  currency: string | null
  countryCode: string | null
  professional: boolean
  totalQuantity: number
  subtotal: Money
  total: Money
  tax: Money | null
  discounts: BasketDiscount[]
  unavailable: boolean
  messages: string[]
  warnings: { code: string | null, message: string }[]
  checkoutValid: boolean
  checkoutHost: string | null
  lines: {
    quantity: number
    sku: string | null
    productHandle: string | null
    productTitle: string | null
    colour: string | null
    length: string | null
    shadeHandle: string | null
    hasImage: boolean
    hasShadeSwatch: boolean
    hasVariantId: boolean
    unitPrice: Money | null
    lineTotal: Money
    hairWeightGrams: number | null
    hairWeightTotalGrams: number | null
    availableForSale: boolean | null
  }[]
}

export interface SkuVariant {
  id: string
  sku: string
  availableForSale: boolean
  quantityAvailable: number | null
  price: Money
}

export interface BasketGateway {
  request<T>(query: string, variables?: Record<string, unknown>): Promise<T>
}

export function decimalAmount(amount: string | null | undefined): string | null {
  if (!amount || !/^-?\d+(?:\.\d+)?$/.test(amount)) {
    return null
  }
  const [whole, fraction = ''] = amount.split('.')
  return `${whole}.${fraction.padEnd(2, '0').slice(0, 2)}`
}

export function indexVariantsBySku(variants: SkuVariant[]): Map<string, SkuVariant> {
  const index = new Map<string, SkuVariant>()
  for (const variant of variants) {
    if (variant.sku !== '') {
      index.set(variant.sku, variant)
    }
  }
  return index
}

export function lookupVariants(index: Map<string, SkuVariant>, skus: readonly string[]): { found: SkuVariant[], missing: string[] } {
  const found: SkuVariant[] = []
  const missing: string[] = []
  for (const sku of skus) {
    const variant = index.get(sku)
    if (variant) {
      found.push(variant)
    }
    else {
      missing.push(sku)
    }
  }
  return { found, missing }
}

function optionValue(options: { name: string, value: string }[] | undefined, pattern: RegExp): string | null {
  return options?.find(option => pattern.test(option.name))?.value ?? null
}

function hairWeightGrams(value: string | null | undefined): number | null {
  if (!value) {
    return null
  }
  try {
    const parsed = JSON.parse(value) as { value?: unknown, unit?: unknown }
    if (parsed.unit === 'GRAMS' && typeof parsed.value === 'number') {
      return parsed.value
    }
  }
  catch {
    return null
  }
  return null
}

export function assessCheckoutUrl(url: string): { valid: boolean, host: string | null } {
  try {
    const parsed = new URL(url)
    const shopHost = parsed.hostname === DEVELOPMENT_STORE_DOMAIN || parsed.hostname.endsWith('.myshopify.com') || parsed.hostname.endsWith('.shopify.com')
    const valid = parsed.protocol === 'https:' && shopHost
    return { valid, host: valid ? parsed.hostname : null }
  }
  catch {
    return { valid: false, host: null }
  }
}

export function mapCart(cart: CartPayload | null, userErrors: CartUserError[] = [], warnings: CartWarning[] = []): Basket | null {
  const messages = userErrors.map(error => error.message).filter(Boolean)
  if (!cart) {
    return null
  }
  const lines = cart.lines.nodes.map((line) => {
    const merchandise = line.merchandise
    const grams = hairWeightGrams(merchandise?.product?.metafield?.value)
    const swatch = merchandise?.metafield?.reference?.field?.reference?.image
    const lineTotal = line.cost.totalAmount
    return {
      id: line.id,
      quantity: line.quantity,
      merchandiseId: merchandise?.id ?? null,
      availableForSale: merchandise?.availableForSale ?? null,
      sku: merchandise?.sku ?? null,
      productHandle: merchandise?.product?.handle ?? null,
      productTitle: merchandise?.product?.title ?? null,
      colour: optionValue(merchandise?.selectedOptions, SHADE_OPTION),
      length: optionValue(merchandise?.selectedOptions, LENGTH_OPTION),
      image: merchandise?.image ?? null,
      shadeHandle: merchandise?.metafield?.reference?.handle ?? null,
      shadeSwatchUrl: swatch?.url ?? null,
      unitPrice: line.cost.amountPerQuantity ?? merchandise?.price ?? null,
      lineTotal,
      hairWeightGrams: grams,
      hairWeightTotalGrams: grams === null ? null : grams * line.quantity,
      quantityAvailable: merchandise?.quantityAvailable ?? null,
      cost: lineTotal,
    }
  })
  const soldOut = lines.some(line => line.availableForSale === false || line.merchandiseId === null)
  const stockWarning = warnings.some(warning => STOCK_WARNING.test(warning.code ?? ''))
  const checkout = assessCheckoutUrl(cart.checkoutUrl)
  if (!checkout.valid) {
    messages.push('Shopify did not return a hosted checkout URL')
  }
  const currency = cart.cost.subtotalAmount.currencyCode === cart.cost.totalAmount.currencyCode
    ? cart.cost.totalAmount.currencyCode
    : null
  const discounts: BasketDiscount[] = [
    ...(cart.discountCodes ?? []).map(discount => ({ code: discount.code, applicable: discount.applicable, amount: null })),
    ...(cart.discountAllocations ?? []).map(discount => ({ code: null, applicable: true, amount: discount.discountedAmount })),
  ]
  return {
    id: cart.id,
    checkoutUrl: checkout.valid ? cart.checkoutUrl : '',
    totalQuantity: cart.totalQuantity,
    currency,
    countryCode: cart.buyerIdentity?.countryCode ?? null,
    customerId: cart.buyerIdentity?.customer?.id ?? null,
    purchasingLocationId: cart.buyerIdentity?.purchasingCompany?.location?.id ?? null,
    subtotal: cart.cost.subtotalAmount,
    total: cart.cost.totalAmount,
    tax: cart.cost.totalTaxAmount ?? null,
    discounts,
    lines,
    unavailable: messages.length > 0 || soldOut || stockWarning,
    messages,
    warnings,
  }
}

export function interpretCartResult(result: CartMutation | null | undefined, absentMessage = 'Shopify did not return the basket.'): BasketOutcome {
  const warnings = result?.warnings ?? []
  const userErrors = (result?.userErrors ?? []).map(error => error.message).filter(Boolean)
  const basket = mapCart(result?.cart ?? null, result?.userErrors ?? [], warnings)
  const messages = [...userErrors]
  if (!basket && messages.length === 0) {
    messages.push(absentMessage)
  }
  return { basket, messages: basket?.messages ?? messages, warnings, userErrors }
}

export function mapCartMutation(result: CartMutation | null | undefined): Basket | null {
  return interpretCartResult(result).basket
}

export function toPublicBasket(basket: Basket | null): PublicBasket | null {
  if (!basket) {
    return null
  }
  const checkout = assessCheckoutUrl(basket.checkoutUrl)
  return {
    currency: basket.currency,
    countryCode: basket.countryCode,
    professional: basket.purchasingLocationId !== null,
    totalQuantity: basket.totalQuantity,
    subtotal: basket.subtotal,
    total: basket.total,
    tax: basket.tax,
    discounts: basket.discounts,
    unavailable: basket.unavailable,
    messages: basket.messages,
    warnings: basket.warnings.map(warning => ({ code: warning.code, message: warning.message })),
    checkoutValid: checkout.valid,
    checkoutHost: checkout.host,
    lines: basket.lines.map(line => ({
      quantity: line.quantity,
      sku: line.sku,
      productHandle: line.productHandle,
      productTitle: line.productTitle,
      colour: line.colour,
      length: line.length,
      shadeHandle: line.shadeHandle,
      hasImage: line.image !== null,
      hasShadeSwatch: line.shadeSwatchUrl !== null,
      hasVariantId: line.merchandiseId !== null,
      unitPrice: line.unitPrice,
      lineTotal: line.lineTotal,
      hairWeightGrams: line.hairWeightGrams,
      hairWeightTotalGrams: line.hairWeightTotalGrams,
      availableForSale: line.availableForSale,
    })),
  }
}

export async function createBasket(
  domain: string,
  gateway: BasketGateway,
  lines: { merchandiseId: string, quantity: number }[],
  buyerIdentity?: CartBuyerIdentity,
): Promise<BasketOutcome> {
  assertBasketDevelopmentStore(domain)
  const input: { buyerIdentity: CartBuyerIdentity | { countryCode: 'GB' }, lines?: { merchandiseId: string, quantity: number }[] } = {
    buyerIdentity: buyerIdentity ?? { countryCode: 'GB' },
  }
  if (lines.length > 0) {
    input.lines = lines
  }
  const data = await gateway.request<{ cartCreate: CartMutation }>(CART_CREATE, { input })
  return interpretCartResult(data.cartCreate)
}

export async function readBasket(domain: string, gateway: BasketGateway, cartId: string): Promise<BasketOutcome> {
  assertBasketDevelopmentStore(domain)
  const data = await gateway.request<{ cart: CartPayload | null }>(CART_QUERY, { cartId })
  return interpretCartResult({ cart: data.cart, userErrors: [], warnings: [] }, 'Shopify did not return a basket for that identifier.')
}

export async function addBasketLines(domain: string, gateway: BasketGateway, cartId: string, lines: { merchandiseId: string, quantity: number }[]): Promise<BasketOutcome> {
  assertBasketDevelopmentStore(domain)
  const data = await gateway.request<{ cartLinesAdd: CartMutation }>(CART_LINES_ADD, { cartId, lines })
  return interpretCartResult(data.cartLinesAdd)
}

export async function updateBasketLines(domain: string, gateway: BasketGateway, cartId: string, lines: { id: string, quantity: number }[]): Promise<BasketOutcome> {
  assertBasketDevelopmentStore(domain)
  const data = await gateway.request<{ cartLinesUpdate: CartMutation }>(CART_LINES_UPDATE, { cartId, lines })
  return interpretCartResult(data.cartLinesUpdate)
}

export function retailPurchasingRestored(basket: Basket, retailBySku: Record<string, string>): boolean {
  if (basket.purchasingLocationId) {
    return false
  }
  return basket.lines.every((line) => {
    if (!line.sku || !line.unitPrice) {
      return false
    }
    return line.unitPrice.currencyCode === 'GBP' && line.unitPrice.amount === retailBySku[line.sku]
  })
}

export async function updateBasketBuyer(
  domain: string,
  gateway: BasketGateway,
  cartId: string,
  buyerIdentity: CartBuyerIdentity,
): Promise<BasketOutcome> {
  assertBasketDevelopmentStore(domain)
  const data = await gateway.request<{ cartBuyerIdentityUpdate: CartMutation }>(CART_BUYER_IDENTITY, { cartId, buyerIdentity })
  return interpretCartResult(data.cartBuyerIdentityUpdate)
}

export async function restoreRetailBuyer(
  domain: string,
  gateway: BasketGateway,
  cartId: string,
  retailBySku: Record<string, string>,
): Promise<BasketOutcome & { invalidated: boolean }> {
  const outcome = await updateBasketBuyer(domain, gateway, cartId, {
    countryCode: 'GB',
    customerAccessToken: null,
    companyLocationId: null,
  })
  if (!outcome.basket || !retailPurchasingRestored(outcome.basket, retailBySku)) {
    return {
      basket: null,
      invalidated: true,
      messages: ['Shopify did not restore retail purchasing context. The previous basket must not be reused.'],
      warnings: outcome.warnings,
      userErrors: outcome.userErrors,
    }
  }
  return { ...outcome, invalidated: false }
}

export async function removeBasketLines(domain: string, gateway: BasketGateway, cartId: string, lineIds: string[]): Promise<BasketOutcome> {
  assertBasketDevelopmentStore(domain)
  const data = await gateway.request<{ cartLinesRemove: CartMutation }>(CART_LINES_REMOVE, { cartId, lineIds })
  return interpretCartResult(data.cartLinesRemove)
}
