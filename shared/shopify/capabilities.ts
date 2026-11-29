import { SHOPIFY_API_VERSION_RECORD } from './version.ts'

/**
 * What a development store is allowed to suggest, and what it cannot prove.
 * A read-only development-store call does not confirm Grow or Shopify Payments.
 */
export const commerceCapabilities = {
  api: SHOPIFY_API_VERSION_RECORD,
  proposedPlan: 'Shopify Grow with Shopify Payments',
  liveDevelopmentStoreCalls: 'read-only' as const,
  growProductionConfirmed: false,
  shopifyPaymentsConfirmed: false,
  approaches: {
    b2bCatalogue: 'One B2B market catalogue with a 10% adjustment. Not validated.',
    segmentDiscount: 'Automatic discount for an approved customer segment. Fallback only, applied by Shopify at cart and checkout. Not validated.',
    sharedDiscountCode: 'Not used. A shared code is not the trade control.',
  },
  developmentStoreCannotProve: [
    'Shopify Payments',
    'Behaviour of the paid Grow subscription',
    'Buyer-contextual checkout prices on that subscription',
    'Admin API companyCreate on a production Grow shop',
  ],
} as const
