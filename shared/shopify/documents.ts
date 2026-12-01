const MONEY = `
  fragment MoneyFields on MoneyV2 {
    amount
    currencyCode
  }
`

const CART = `
  fragment CartFields on Cart {
    id
    checkoutUrl
    totalQuantity
    buyerIdentity {
      countryCode
      purchasingCompany { location { id } }
    }
    discountCodes { code applicable }
    discountAllocations { discountedAmount { ...MoneyFields } }
    cost {
      subtotalAmount { ...MoneyFields }
      totalAmount { ...MoneyFields }
      totalTaxAmount { ...MoneyFields }
    }
    lines(first: 50) {
      nodes {
        id
        quantity
        cost {
          amountPerQuantity { ...MoneyFields }
          subtotalAmount { ...MoneyFields }
          totalAmount { ...MoneyFields }
        }
        merchandise {
          ... on ProductVariant {
            id
            sku
            title
            availableForSale
            quantityAvailable
            selectedOptions { name value }
            price { ...MoneyFields }
            image { url altText width height }
            product {
              handle
              title
              metafield(namespace: "custom", key: "hair_weight") { value type }
            }
            metafield(namespace: "custom", key: "shade") {
              reference {
                ... on Metaobject {
                  handle
                  field(key: "swatch_image") {
                    reference { ... on MediaImage { image { url altText } } }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
  ${MONEY}
`

const CART_CONTEXT = '@inContext(country: GB, language: EN)'

export const PRODUCT_BY_HANDLE = `
  query ProductByHandle($handle: String!, $identifiers: [HasMetafieldsIdentifier!]!)
    @inContext(country: GB, language: EN) {
    product(handle: $handle) {
      id
      title
      handle
      description
      featuredImage { url altText width height }
      options { name values }
      priceRange { minVariantPrice { ...MoneyFields } }
      metafields(identifiers: $identifiers) { namespace key value type }
      variants(first: 100) {
        pageInfo { hasNextPage }
        nodes {
          id
          title
          sku
          availableForSale
          quantityAvailable
          selectedOptions { name value }
          price { ...MoneyFields }
          image { url altText width height }
        }
      }
    }
  }
  ${MONEY}
`

export const PRODUCT_PRICE_FOR_BUYER = `
  query ProductPriceForBuyer($handle: String!, $customerAccessToken: String!, $companyLocationId: ID!)
    @inContext(country: GB, language: EN, buyer: { customerAccessToken: $customerAccessToken, companyLocationId: $companyLocationId }) {
    product(handle: $handle) {
      id
      handle
      priceRange { minVariantPrice { ...MoneyFields } }
      variants(first: 100) {
        pageInfo { hasNextPage }
        nodes { id sku price { ...MoneyFields } }
      }
    }
  }
  ${MONEY}
`

export const RETAIL_PRODUCT_BY_HANDLE = `
  query RetailProductByHandle($handle: String!) @inContext(country: GB, language: EN) {
    product(handle: $handle) {
      id
      handle
      title
      description
      options { name values }
      metafields(identifiers: [
        { namespace: "custom", key: "hair_weight" }
        { namespace: "custom", key: "hair_type" }
        { namespace: "custom", key: "hair_quality" }
        { namespace: "custom", key: "benefits" }
        { namespace: "custom", key: "specifications" }
        { namespace: "custom", key: "aftercare" }
        { namespace: "custom", key: "application_method" }
        { namespace: "custom", key: "application_guidance" }
        { namespace: "custom", key: "pieces_per_pack" }
      ]) { namespace key value type }
      variants(first: 100) {
        pageInfo { hasNextPage }
        nodes {
          id
          availableForSale
          quantityAvailable
          selectedOptions { name value }
          price { ...MoneyFields }
        }
      }
    }
  }
  ${MONEY}
`

export const RETAIL_COLLECTION_BY_HANDLE = `
  query RetailCollectionByHandle($handle: String!) @inContext(country: GB, language: EN) {
    collection(handle: $handle) {
      id
      title
      handle
      description
      products(first: 12) {
        pageInfo { hasNextPage }
        nodes {
          id
          handle
          title
          description
          options { name values }
          metafield(namespace: "custom", key: "hair_weight") { value type }
          variants(first: 100) {
            pageInfo { hasNextPage }
            nodes {
              id
              availableForSale
              selectedOptions { name value }
              price { ...MoneyFields }
            }
          }
        }
      }
    }
  }
  ${MONEY}
`

export const COLLECTION_BY_HANDLE = `
  query CollectionByHandle($handle: String!) @inContext(country: GB, language: EN) {
    collection(handle: $handle) {
      id
      title
      handle
      description
      image { url altText }
      products(first: 50) {
        pageInfo { hasNextPage }
        nodes {
          id
          handle
          title
          featuredImage { url altText }
          priceRange { minVariantPrice { ...MoneyFields } }
        }
      }
    }
  }
  ${MONEY}
`

export const CART_CREATE = `
  mutation CartCreate($input: CartInput!) ${CART_CONTEXT} {
    cartCreate(input: $input) {
      cart { ...CartFields }
      userErrors { field message code }
      warnings { code message target }
    }
  }
  ${CART}
`

export const CART_LINES_ADD = `
  mutation CartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) ${CART_CONTEXT} {
    cartLinesAdd(cartId: $cartId, lines: $lines) {
      cart { ...CartFields }
      userErrors { field message code }
      warnings { code message target }
    }
  }
  ${CART}
`

export const CART_LINES_UPDATE = `
  mutation CartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) ${CART_CONTEXT} {
    cartLinesUpdate(cartId: $cartId, lines: $lines) {
      cart { ...CartFields }
      userErrors { field message code }
      warnings { code message target }
    }
  }
  ${CART}
`

export const CART_LINES_REMOVE = `
  mutation CartLinesRemove($cartId: ID!, $lineIds: [ID!]!) ${CART_CONTEXT} {
    cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
      cart { ...CartFields }
      userErrors { field message code }
      warnings { code message target }
    }
  }
  ${CART}
`

export const CART_QUERY = `
  query CartQuery($cartId: ID!) ${CART_CONTEXT} {
    cart(id: $cartId) { ...CartFields }
  }
  ${CART}
`

export const CART_BUYER_IDENTITY = `
  mutation CartBuyerIdentityUpdate($cartId: ID!, $buyerIdentity: CartBuyerIdentityInput!) ${CART_CONTEXT} {
    cartBuyerIdentityUpdate(cartId: $cartId, buyerIdentity: $buyerIdentity) {
      cart { ...CartFields }
      userErrors { field message code }
      warnings { code message target }
    }
  }
  ${CART}
`

export const PRODUCT_VARIANTS_BY_HANDLE = `
  query ProductVariantsByHandle($handle: String!) ${CART_CONTEXT} {
    product(handle: $handle) {
      handle
      variants(first: 100) {
        nodes {
          id
          sku
          availableForSale
          quantityAvailable
          price { ...MoneyFields }
        }
      }
    }
  }
  ${MONEY}
`

export const CUSTOMER_IDENTITY = `
  query CustomerIdentity {
    customer {
      id
      emailAddress { emailAddress }
    }
  }
`

export const CUSTOMER_COMPANY_CONTACTS = `
  query CustomerCompanyContacts {
    customer {
      companyContacts(first: 10) {
        pageInfo { hasNextPage }
        nodes {
          company { name }
          locations(first: 10) {
            pageInfo { hasNextPage }
            nodes { id name }
          }
        }
      }
    }
  }
`

export const PROFESSIONAL_RETAIL_PRICES = `
  query ProfessionalRetailPrices @inContext(country: GB, language: EN) {
    genius: product(handle: "genius-weft") { ...ProfessionalVariantPrices }
    nanos: product(handle: "nano-extensions") { ...ProfessionalVariantPrices }
    tapes: product(handle: "invisi-tapes") { ...ProfessionalVariantPrices }
  }
  fragment ProfessionalVariantPrices on Product {
    handle
    variants(first: 100) {
      pageInfo { hasNextPage }
      nodes { id sku price { ...MoneyFields } }
    }
  }
  ${MONEY}
`

export const PROFESSIONAL_BUYER_PRICES = `
  query ProfessionalBuyerPrices($customerAccessToken: String!, $companyLocationId: ID!)
    @inContext(country: GB, language: EN, buyer: { customerAccessToken: $customerAccessToken, companyLocationId: $companyLocationId }) {
    genius: product(handle: "genius-weft") { ...ProfessionalVariantPrices }
    nanos: product(handle: "nano-extensions") { ...ProfessionalVariantPrices }
    tapes: product(handle: "invisi-tapes") { ...ProfessionalVariantPrices }
  }
  fragment ProfessionalVariantPrices on Product {
    handle
    variants(first: 100) {
      pageInfo { hasNextPage }
      nodes { id sku price { ...MoneyFields } }
    }
  }
  ${MONEY}
`

export const CUSTOMER_PROFILE = `
  query CustomerProfile {
    customer {
      id
      firstName
      lastName
      emailAddress { emailAddress }
      addresses(first: 10) { nodes { id } }
      orders(first: 10) { nodes { id name } }
    }
  }
`

export const STOREFRONT_SHOP = `
  query StorefrontShop @inContext(country: GB, language: EN) {
    shop {
      paymentSettings { currencyCode }
    }
    localization {
      country { isoCode currency { isoCode } }
      availableCountries { isoCode }
    }
  }
`

export const ADMIN_SHOP = `
  query AdminShop {
    shop { currencyCode }
  }
`

export const ADMIN_SCOPES = `
  query AdminAccessScopes {
    currentAppInstallation {
      accessScopes { handle }
    }
  }
`

export const COMPANY_PROBE = `
  query CompanyAdministrationProbe {
    companies(first: 10) {
      nodes {
        id
        locations(first: 10) { nodes { id } }
      }
    }
  }
`
