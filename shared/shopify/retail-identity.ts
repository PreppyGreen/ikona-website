import type { Basket, CartBuyerIdentity } from './basket.ts'

export const RETAIL_IDENTITY_PAUSE = 'Checkout is paused until the basket identity is confirmed. Your items are still saved.'

export interface RetailAudience {
  signedIn: boolean
  accessToken: string | null
  /** Keep the current Shopify buyer identity and block checkout. Used when the session cannot be read. */
  preserve?: boolean
  /** The authenticated session is ending. Replace the cart with an anonymous copy of its merchandise. */
  releaseCustomer?: boolean
}

export const GUEST_AUDIENCE: RetailAudience = { signedIn: false, accessToken: null }

export const RELEASED_GUEST_AUDIENCE: RetailAudience = { signedIn: false, accessToken: null, releaseCustomer: true }

/** Retail identity never includes a company location. Phase 4E owns professional purchasing context. */
export function retailBuyerIdentity(accessToken: string | null): CartBuyerIdentity {
  return {
    countryCode: 'GB',
    customerAccessToken: accessToken,
    companyLocationId: null,
  }
}

/** The Storefront token cannot read the cart customer. Shopify confirms the change by accepting it and returning country GB with no company location. */
export function retailIdentityConfirmed(basket: Basket, audience: RetailAudience): boolean {
  if (audience.preserve || basket.countryCode !== 'GB' || basket.purchasingLocationId !== null) {
    return false
  }
  return !audience.signedIn || audience.accessToken !== null
}

/** Reads only the product fields the storefront sends. Identity fields on the body are ignored. */
export function retailProductSelection(body: unknown): { shade: string, length: string, quantity: number } {
  const record = body && typeof body === 'object' ? body as Record<string, unknown> : {}
  return {
    shade: typeof record.shade === 'string' ? record.shade : '',
    length: typeof record.length === 'string' ? record.length : '',
    quantity: typeof record.quantity === 'number' ? record.quantity : Number(record.quantity),
  }
}

/** Reads only the line key and quantity. A browser cannot name a customer, token, or company location. */
export function retailBasketChange(body: unknown): { id: string, quantity: number } {
  const record = body && typeof body === 'object' ? body as Record<string, unknown> : {}
  return {
    id: typeof record.id === 'string' ? record.id : '',
    quantity: typeof record.quantity === 'number' ? record.quantity : Number(record.quantity),
  }
}
