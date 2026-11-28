# ADR 0002: Commerce boundary

## Status

Accepted. The Grow subscription remains subject to Phase 1B.

## Context

Commerce data must have one owner, and checkout must not be rebuilt.

## Options

- Shopify Storefront, Customer Account, and Admin APIs, called from the server.
- The `@nuxtjs/shopify` module, including its browser client.
- A custom commerce service.

## Choice

Shopify remains the system of record. This application will use direct typed GraphQL on the server. Checkout is Shopify-hosted and paid with Shopify Payments. The proposed plan is Grow.

## Consequences

No card data, no local price overrides, and no second product database. Phase 1 does not install a Shopify client. Phase 1B must show that trade pricing works on the production plan, not only on a development store.

## Dependencies

ADR 0001 for the server runtime. ADR 0004 for the trade price.
