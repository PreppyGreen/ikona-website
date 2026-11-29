export class ShopifyNotConfiguredError extends Error {
  readonly missing: string[]

  constructor(missing: string[]) {
    super('Shopify development store is not configured')
    this.name = 'ShopifyNotConfiguredError'
    this.missing = missing
  }
}

export class ShopifyRequestError extends Error {
  readonly status: number
  readonly requestId: string | null
  readonly codes: string[]

  constructor(message: string, details: { status: number, requestId: string | null, codes: string[] }) {
    super(message)
    this.name = 'ShopifyRequestError'
    this.status = details.status
    this.requestId = details.requestId
    this.codes = details.codes
  }
}
