/**
 * Hand-written result types for the pinned 2026-10 operations in `documents.ts`.
 * Schema codegen needs a development-store token to introspect, so it is not
 * added until that store is available.
 */

export interface Money {
  amount: string
  currencyCode: string
}

export interface ShopifyImage {
  url: string
  altText: string | null
  width?: number | null
  height?: number | null
}

export interface SelectedOption {
  name: string
  value: string
}

export interface Metafield {
  namespace: string
  key: string
  value: string
  type: string
}

export interface ProductVariantNode {
  id: string
  title: string
  sku: string | null
  availableForSale: boolean
  quantityAvailable: number | null
  selectedOptions: SelectedOption[]
  price: Money
  image: ShopifyImage | null
}

export interface ProductQuery {
  product: {
    id: string
    title: string
    handle: string
    description: string
    featuredImage: ShopifyImage | null
    options: { name: string, values: string[] }[]
    priceRange: { minVariantPrice: Money }
    metafields: (Metafield | null)[]
    variants: {
      pageInfo: { hasNextPage: boolean }
      nodes: ProductVariantNode[]
    }
  } | null
}

export interface CollectionQuery {
  collection: {
    id: string
    title: string
    handle: string
    description: string
    image: { url: string, altText: string | null } | null
    products: {
      pageInfo: { hasNextPage: boolean }
      nodes: {
        id: string
        handle: string
        title: string
        featuredImage: { url: string, altText: string | null } | null
        priceRange: { minVariantPrice: Money }
      }[]
    }
  } | null
}

export interface CartUserError {
  field: string[] | null
  message: string
  code: string | null
}

export interface CartWarning {
  code: string | null
  message: string
  target: string | null
}

export interface CartMerchandise {
  id: string
  sku?: string | null
  title?: string | null
  availableForSale: boolean
  quantityAvailable?: number | null
  selectedOptions?: SelectedOption[]
  price?: Money
  image?: ShopifyImage | null
  product?: {
    handle: string
    title: string
    metafield?: { value: string, type: string } | null
  } | null
  metafield?: {
    reference?: {
      handle?: string | null
      field?: { reference?: { image?: { url: string, altText: string | null } | null } | null } | null
    } | null
  } | null
}

export interface CartLineNode {
  id: string
  quantity: number
  cost: { totalAmount: Money, amountPerQuantity?: Money, subtotalAmount?: Money }
  merchandise: CartMerchandise | null
}

export interface CartPayload {
  id: string
  checkoutUrl: string
  totalQuantity: number
  buyerIdentity?: {
    countryCode: string | null
    customer?: { id: string } | null
    purchasingCompany?: { location?: { id: string } | null } | null
  } | null
  discountCodes?: { code: string, applicable: boolean }[]
  discountAllocations?: { discountedAmount: Money }[]
  cost: {
    subtotalAmount: Money
    totalAmount: Money
    totalTaxAmount?: Money | null
  }
  lines: { nodes: CartLineNode[] }
}

export interface CartMutation {
  cart: CartPayload | null
  userErrors: CartUserError[]
  warnings?: CartWarning[]
}

export interface VariantLookupQuery {
  product: {
    handle: string
    variants: {
      nodes: {
        id: string
        sku: string | null
        availableForSale: boolean
        quantityAvailable: number | null
        price: Money
      }[]
    }
  } | null
}

export interface CustomerIdentityQuery {
  customer: {
    id: string
    emailAddress: { emailAddress: string } | null
  } | null
}

export interface CustomerProfileQuery {
  customer: {
    id: string
    firstName: string | null
    lastName: string | null
    emailAddress: { emailAddress: string } | null
    addresses: { nodes: { id: string }[] }
    orders: { nodes: { id: string, name: string | null }[] }
  } | null
}

export interface StorefrontShopQuery {
  shop: { paymentSettings: { currencyCode: string } }
  localization: {
    country: { isoCode: string, currency: { isoCode: string } }
    availableCountries: { isoCode: string }[]
  }
}

export interface AdminShopQuery {
  shop: { currencyCode: string }
}

export interface AdminScopesQuery {
  currentAppInstallation: {
    accessScopes: { handle: string }[]
  }
}

export interface CompanyProbeQuery {
  companies: {
    nodes: {
      id: string
      locations: { nodes: { id: string }[] }
    }[]
  }
}
