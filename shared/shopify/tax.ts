export interface TaxShop {
  taxesIncluded?: boolean
  currencyCode?: string
}

/** The page may say prices include VAT only when this environment claims it and Admin returned the same fact for GBP. */
export function verifiedTaxesIncluded(claim: string | undefined, shop: TaxShop | null | undefined): boolean {
  return claim === 'true' && shop?.taxesIncluded === true && shop.currencyCode === 'GBP'
}
