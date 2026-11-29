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

No card data, no local price overrides, and no second product database. Phase 1B adds direct server-side GraphQL for API `2026-10` and does not install `@nuxtjs/shopify`. Trade pricing on the production plan is still unproven: the development-store credentials required to run the spike were not available.

## Dependencies

ADR 0001 for the server runtime. ADR 0004 for the trade price.
