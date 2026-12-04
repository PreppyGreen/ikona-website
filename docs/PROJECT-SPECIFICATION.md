# Project specification

IKONA Hair is a premium UK storefront for professional hair extensions, planned for a January 2027 launch subject to product readiness. It serves retail customers and verified salons in one shop. The language is British English, the currency is GBP, and the locale is `en-GB`. The primary domain is `ikonahair.com`.

Shopify owns products, variants, inventory, prices, discounts, carts, customers, orders, refunds, and fulfilment. Accepted editorial lives in Nuxt Content and is included in the production build. See `docs/READINESS.md`. This application renders pages, enforces cache boundaries, and calls Shopify from the server. It does not collect card details.

The existing signup website stays in its own repository and remains operational. Its newsletter records stay in the existing DynamoDB table. This project must not recreate, modify, or migrate that table. Signup infrastructure and branding will be supplied separately.

Phase 1 delivers a local foundation only: documentation, a Nuxt shell, tests, and infrastructure templates. It does not publish the catalogue, accounts, journal, or a production site.

Phase 2B is complete. The homepage and the shared header and footer are frozen at the approved layout. Phase 3A is approved. The shop entrance and collection pages are frozen, with `docs/design/review/phase-3a-final/` as their visual baseline. Phase 3B is the product detail page. The accepted journal and customer editorial are in the production build.

Provisional retail prices, including VAT, are Genius Weft £375/£425/£475, Nanos £165/£195/£225, and Invisi Tapes £195/£225/£255 for 20, 22, and 24 inch. Shopify will be authoritative for the live figures. The proposed homepage line is "Where hair becomes iconic." It is draft copy.

Out of scope until a later approved phase: AI shade matching, subscriptions, international commerce, a separate wholesale shop, custom payments, and invented reviews.
