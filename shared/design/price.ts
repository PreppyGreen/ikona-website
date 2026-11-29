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
