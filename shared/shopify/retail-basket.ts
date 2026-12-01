import { createHash } from 'node:crypto'
import { formatGbp } from '../design/price.ts'
import { assessCheckoutUrl, decimalAmount, type Basket } from './basket.ts'
import { emptyShopperBasket, type ShopperBasket } from './shopper-basket.ts'

export function basketLineKey(lineId: string): string {
  return createHash('sha256').update(lineId).digest('base64url').slice(0, 22)
}

function wholeGrams(value: number | null): number | null {
  if (value === null || !Number.isFinite(value) || value <= 0) {
    return null
  }
  return Math.round(value)
}

export function toShopperBasket(basket: Basket | null, taxesIncluded: boolean): ShopperBasket {
  if (!basket) {
    return emptyShopperBasket(taxesIncluded)
  }
  const currency = basket.currency === 'GBP' ? 'GBP' : null
  const lines = basket.lines.map(line => ({
    id: basketLineKey(line.id),
    quantity: line.quantity,
    productHandle: line.productHandle,
    productTitle: line.productTitle,
    shade: line.colour,
    length: line.length,
    shadeHandle: line.shadeHandle,
    unitPrice: currency && line.unitPrice?.currencyCode === 'GBP' ? formatGbp(decimalAmount(line.unitPrice.amount) ?? '') : null,
    lineTotal: currency && line.lineTotal.currencyCode === 'GBP' ? formatGbp(decimalAmount(line.lineTotal.amount) ?? '') : null,
    packGrams: wholeGrams(line.hairWeightGrams),
    available: line.availableForSale !== false && line.merchandiseId !== null && line.quantity > 0,
    quantityAvailable: line.quantityAvailable,
  }))
  const unavailable = basket.unavailable || lines.some(line => !line.available)
  return {
    totalQuantity: basket.totalQuantity,
    subtotal: currency ? formatGbp(decimalAmount(basket.subtotal.amount) ?? '') : null,
    currency,
    taxesIncluded: taxesIncluded && currency === 'GBP',
    unavailable,
    messages: basket.messages,
    checkoutReady: lines.length > 0 && !unavailable && assessCheckoutUrl(basket.checkoutUrl).valid,
    lines,
  }
}

export function checkoutDestination(url: string): string | null {
  return assessCheckoutUrl(url).valid ? url : null
}
