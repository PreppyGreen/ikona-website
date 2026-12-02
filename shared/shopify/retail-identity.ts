import type { Basket, CartBuyerIdentity } from './basket.ts'

export const RETAIL_IDENTITY_PAUSE = 'Checkout is paused until the basket identity is confirmed. Your items are still saved.'

export interface RetailAudience {
  signedIn: boolean
  accessToken: string | null
  /**
   * Company location selected by server-side eligibility. The browser cannot supply it.
   * Null removes a professional location. Absent means this audience does not change one.
   */
  companyLocationId?: string | null
  /** Keep the current Shopify buyer identity and block checkout. Used when the session cannot be read. */
  preserve?: boolean
  /** The authenticated session is ending. Replace the cart with an anonymous copy of its merchandise. */
  releaseCustomer?: boolean
}

export const GUEST_AUDIENCE: RetailAudience = { signedIn: false, accessToken: null }

export const RELEASED_GUEST_AUDIENCE: RetailAudience = { signedIn: false, accessToken: null, releaseCustomer: true }

/** The server chooses the company location. A signed-out buyer never keeps one. */
export function retailBuyerIdentity(accessToken: string | null, companyLocationId: string | null = null): CartBuyerIdentity {
  return {
    countryCode: 'GB',
    customerAccessToken: accessToken,
    companyLocationId: accessToken ? companyLocationId : null,
  }
}

/** Shopify confirms buyer identity by accepting the update and returning the location this server selected. */
export function retailIdentityConfirmed(basket: Basket, audience: RetailAudience): boolean {
  const expectedLocation = audience.accessToken ? (audience.companyLocationId ?? null) : null
  if (audience.preserve || basket.countryCode !== 'GB' || basket.purchasingLocationId !== expectedLocation) {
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
