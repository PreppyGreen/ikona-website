# Shopify integration

No Shopify client is installed in Phase 1. The later integration is direct typed GraphQL in `server/services`, generated from one pinned API version. The version to re-check at the start of Phase 1B is `2026-10`. `@nuxtjs/shopify` is not the integration boundary, because the Admin API and buyer-specific queries must stay on the server and out of the public cache.

Recommended production plan: Shopify Grow with Shopify Payments, subject to the Phase 1B trade-pricing spike. Plus is not required for one headless storefront or one 10% B2B market catalogue. Basic is a poor fit because trade applications contain customer details and the team needs staff accounts.

Checkout is the Cart API `checkoutUrl`. The browser is redirected when the buyer is ready. Checkout URLs expire and are not cached. Card data never touches this application.

The proposed trade price is one catalogue-wide 10% adjustment on a single B2B market. Approved stylists are company contacts. The cart is updated with the customer access token and company location ID. Shopify calculates the price. A shared discount code is not the control. If Grow cannot administer companies through the API, staff create the company in Shopify admin. That limitation has to be recorded in Phase 1B before the storefront is built.

Customer login will be Shopify-hosted OAuth with `state` and PKCE. The callback path is `/account/callback`. CloudFront forwards only `code`, `state`, and `error`, and only on that path. Allowed methods are GET and HEAD. Tokens will be encrypted HttpOnly cookies. There is no local password database.

Cookie-authenticated browser mutations in Phase 4 use CSRF protection. Shopify webhooks are not CSRF flows. They are authenticated with the HMAC of the raw body, and handlers must be idempotent.

Public product HTML shows the retail price. Professional prices are requested on an uncached route after login.
