import type { CartMutation, CartPayload, CartUserError, Money } from './types.ts'

export interface BasketLine {
  id: string
  quantity: number
  merchandiseId: string | null
  availableForSale: boolean | null
  cost: Money
}

export interface Basket {
  id: string
  checkoutUrl: string
  totalQuantity: number
  subtotal: Money
  total: Money
  lines: BasketLine[]
  unavailable: boolean
  messages: string[]
}

export function mapCart(cart: CartPayload | null, userErrors: CartUserError[] = []): Basket | null {
  const messages = userErrors.map(error => error.message).filter(Boolean)
  if (!cart) {
    return null
  }
  const lines = cart.lines.nodes.map(line => ({
    id: line.id,
    quantity: line.quantity,
    merchandiseId: line.merchandise?.id ?? null,
    availableForSale: line.merchandise?.availableForSale ?? null,
    cost: line.cost.totalAmount,
  }))
  const soldOut = lines.some(line => line.availableForSale === false || line.merchandiseId === null)
  const checkoutUrl = cart.checkoutUrl.startsWith('https://') ? cart.checkoutUrl : ''
  if (!checkoutUrl) {
    messages.push('Shopify did not return a hosted checkout URL')
  }
  return {
    id: cart.id,
    checkoutUrl,
    totalQuantity: cart.totalQuantity,
    subtotal: cart.cost.subtotalAmount,
    total: cart.cost.totalAmount,
    lines,
    unavailable: messages.length > 0 || soldOut,
    messages,
  }
}

export function mapCartMutation(result: CartMutation | null | undefined): Basket | null {
  if (!result) {
    return null
  }
  return mapCart(result.cart, result.userErrors)
}
