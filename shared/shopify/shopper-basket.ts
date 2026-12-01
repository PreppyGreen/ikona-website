export interface ShopperBasketLine {
  id: string
  quantity: number
  productHandle: string | null
  productTitle: string | null
  shade: string | null
  length: string | null
  shadeHandle: string | null
  unitPrice: string | null
  lineTotal: string | null
  packGrams: number | null
  available: boolean
  quantityAvailable: number | null
}

export interface ShopperBasket {
  totalQuantity: number
  subtotal: string | null
  currency: string | null
  taxesIncluded: boolean
  unavailable: boolean
  messages: string[]
  checkoutReady: boolean
  lines: ShopperBasketLine[]
}

const LINE_KEY = /^[A-Za-z0-9_-]{22}$/

export function emptyShopperBasket(taxesIncluded = false): ShopperBasket {
  return {
    totalQuantity: 0,
    subtotal: null,
    currency: null,
    taxesIncluded,
    unavailable: false,
    messages: [],
    checkoutReady: false,
    lines: [],
  }
}

export function stockAdjustmentMessage(available: number): string {
  const packs = available === 1 ? '1 pack' : `${available} packs`
  return `Only ${packs} of this shade and length are currently available. We've updated your basket.`
}

export function isStockAdjustmentMessage(message: string): boolean {
  return message.startsWith('Only ') && message.includes('currently available')
}

export function isBasketLineKey(value: string): boolean {
  return LINE_KEY.test(value)
}

export function quantityIncreaseDisabled(quantity: number, quantityAvailable: number | null, available: boolean, busy: boolean): boolean {
  if (busy || !available) {
    return true
  }
  if (quantityAvailable === null || !Number.isInteger(quantityAvailable) || quantityAvailable < 0) {
    return false
  }
  return quantity >= Math.min(99, quantityAvailable)
}
