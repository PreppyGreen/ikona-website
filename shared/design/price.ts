const DECIMAL_AMOUNT = /^(\d+)\.(\d{2})$/

/** Formats a Shopify decimal amount for display. It does not derive a price. */
export function formatGbp(amount: string): string | null {
  const match = DECIMAL_AMOUNT.exec(amount)
  if (!match) {
    return null
  }
  const whole = match[1] ?? ''
  const fraction = match[2] ?? ''
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `£${grouped}.${fraction}`
}

/**
 * Multiplies a normalised Shopify unit amount by a whole quantity.
 * Arithmetic stays in pence. The result is a merchandise amount, not a checkout total.
 */
export function multiplyGbp(amount: string, quantity: number): string | null {
  const match = DECIMAL_AMOUNT.exec(amount)
  if (!match || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    return null
  }
  const pence = Number(match[1]) * 100 + Number(match[2])
  const total = pence * quantity
  if (!Number.isSafeInteger(total)) {
    return null
  }
  return `${Math.trunc(total / 100)}.${String(total % 100).padStart(2, '0')}`
}
