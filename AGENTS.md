# IKONA website

British English, `en-GB`, and GBP. Shopify is authoritative for products, prices, inventory, carts, customers, orders, and checkout. This repository renders the storefront and must not invent prices, reviews, credentials, or photography.

Phase 1 is the local foundation. Phase 1B may call an isolated Shopify development store and must not connect the production shop. Do not deploy AWS, change DNS, modify the separate signup application, or migrate its DynamoDB newsletter table. Do not treat a fixture or a mocked Shopify response as a live integration result.

Follow `docs/DESIGN-SYSTEM.md` before implementing or modifying a frontend page. Phase 2B is complete and the homepage visual design is frozen. Phase 3A is approved and the shop and collection designs are frozen. `docs/design/review/phase-3a-final/` is their visual baseline. Phase 3B is complete. Phase 3C is complete. The basket page, basket drawer, and responsive header are frozen. `docs/design/review/phase-3c-refinement/` and `docs/design/review/phase-3c-acceptance/` are their visual baseline. Do not change those layouts, photographs, colours, or typography without a new approval. Phase 3D is complete. Phase 4A is closed. Phase 4B is complete. The account screenshots in `docs/design/review/phase-4b/` are the frozen visual baseline. Do not change that account layout, colour, or typography without a new approval. Phase 4 is divided into 4A–4F. Phase 4C is closed. The development checkout branding is approved, and sign-out replaces the cart with an anonymous copy of its merchandise. Phase 4D is complete and frozen. Its visual design is commit `b00e22d` and its live acceptance is commit `a592b77`. Phase 4E.1 findings are approved. Phase 4E.2 is the read-only desk and is not accepted. Do not release the Shopify app, create the review metaobject, or start Phase 4E.3 or Phase 4F without a separate approval. Do not publish empty journal routes.

Do not add Pinia, DynamoDB, Storyblok, the standalone `nitro` package, or `@nuxtjs/shopify` unless a later approved phase requires it. Keep the Nitro preset on bundled Nitro 2 and `aws-lambda`, with streaming off.

Public HTML must not contain a content-security-policy nonce if it is cacheable. Session cookies, preview content, trade prices, and `Set-Cookie` responses are `private, no-store`. Unknown routes fail closed.

Node.js 24 is required for local commands, CircleCI, and Lambda. See `docs/` before changing architecture.
