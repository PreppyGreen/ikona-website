# Implementation plan

Phase 2B is complete. The homepage design is frozen. Phase 3 is written below for approval and has not started. Later phases start only after an explicit approval.

## Phase 1

Documentation, Cursor rules, Nuxt 4.7 shell, design tokens, health endpoint, cache and origin controls, Vitest, Playwright, the Lambda invoke check, SAM templates, and CircleCI. No deploy and no Shopify connection.

## Phase 1B

The server-side client, OAuth routes, cache isolation, and `npm run validate:shopify` are in place. The command loads `.env` without overriding variables already in the process. A read-only call to the IKONA development store accepted the Storefront token, confirmed GBP for GB, and accepted Customer Account API discovery. Admin client-credentials authentication has not succeeded, so company and scope checks have not run. No product, collection, basket, login, or trade-price check has been completed. Mocked responses are not recorded as live results. A development store result is not proof of Shopify Grow. Do not connect the production store for this spike.

## Phase 2

Phase 2A is the design system. Phase 2B is complete. It freezes the homepage and the shared header and footer. The approved screenshots in `docs/design/review/phase-2c/` are the visual regression references for 320, 390, 768 and 1440 pixels. They stay in place. A later visual change needs a new approval before those files are replaced. The official commercial photography, verified shade names, legal pages, and newsletter integration are still outstanding. Shop, product, journal, basket, and account routes stay unpublished.

Phase 2B does not launch the site. It does not deploy, change AWS, or change Shopify.

Technical acceptance, 30 November 2026:

- Lint, type checking, unit tests, browser tests, and the production build passed.
- At 320, 390, 768 and 1440 the homepage has no horizontal overflow.
- Keyboard order starts at Skip to content. Focus is a 2 pixel outline, offset by 3 pixels. Header controls on burgundy use champagne.
- Header utility icons are 30 pixels inside 44 pixel buttons. Primary actions and the focused skip link meet 44 pixels. Desktop navigation labels are 44 pixels high. The shortest label, Shop, is narrower than 44 pixels and remains as approved.
- Hover is limited to a fine pointer: navigation underline, champagne button lightening, collection image scale, and footer social fill.
- Every homepage image has width and height. The hero uses `picture` and `fetchpriority="high"`. Shade images are WebP with `srcset` and `sizes`. Later images are lazy. Display ratios are reserved, so the layout does not wait on the file.
- Public HTML does not link to `/shop`, `/journal`, `/account`, or `/basket`.

## Phase 3

Commerce implementation plan, for approval. Do not start until this plan is approved. Do not deploy, change AWS, or change Shopify configuration as part of the plan.

### Goal

Publish the consumer catalogue on the development store: collection listings, product pages, and the basket. Shopify remains the source of products, prices, inventory, and checkout URLs. The storefront renders those values. It does not invent a price or calculate a trade price.

The frozen homepage stays visually unchanged. Collection cards and header actions gain links only when the matching route exists.

### In scope

- Three collection routes, Genius Wefts, Nanos, and Invisi Tapes, rendered with the existing shop pattern and `IkonaCollectionCard`. Pass `href` only after that route returns a Shopify collection.
- A product page using the existing product pattern: gallery, name, description, one Shopify price, shade, length, pack weight, quantity, stock, and add to basket. Accordions stay free of unapproved claims. The sticky add-to-basket bar uses the specified pattern. Its scroll threshold is decided in this phase.
- A basket page using `IkonaBasketLine` and `IkonaSummary`, mapped through `shared/shopify/basket.ts`. Checkout opens only an HTTPS Shopify checkout URL returned by the existing cart flow. The page does not collect card details.
- Public catalogue queries use the Storefront client in `server/services/shopify/storefront.ts` with country GB and the retail context. Professional prices stay on `GET /api/professional-prices`, which is already `private, no-store`.
- A retail basket uses the anonymous `cartCreate` path already validated on the development store. A professional basket keeps the existing rule: identity and company location are set before lines are added, and a checkout URL is returned only when Shopify applied that context.
- Header, footer, and homepage actions become links only for the routes this phase publishes. Search, account, journal, Our Story, legal pages, and professional applications stay as dialogs.

### Out of scope

- Production deploy, DNS, AWS changes, and production Shopify.
- Customer account pages, orders, addresses, and trade applications. Those remain Phase 4. The existing development login routes stay as they are.
- Journal, Our Story, legal pages, newsletter storage, and shade-match uploads.
- Reviews, delivery prices, sourcing claims, and longevity claims.
- A replacement checkout, Pinia, DynamoDB, Storyblok, or `@nuxtjs/shopify`.
- Changes to the frozen homepage layout, photography, colour, or typography.

### Dependencies before build

- Admin client-credentials authentication, company location, and catalogue scope checks succeed against the development store. Phase 1B has not completed the Admin check.
- The development store contains the three collections, their products, shades, lengths, and GBP prices. A fixture is not a live result.
- Shade names and codes are verified against those products before they are treated as final.
- Approved product copy replaces a proposed sentence where a product page would otherwise invent a claim.
- Basket mutations stay behind `NUXT_SHOPIFY_LIVE_WRITE=true` and the development-store domain guard. This plan does not turn that flag on.

### Order of work, after approval

1. Read the development-store collections and products through the existing Storefront client. Record handles, variant SKUs, and retail prices. Do not copy those prices into the repository as the live source.
2. Add a collection route only when that read returns the collection. Empty catalogue routes stay unpublished.
3. Add a product route for a returned product. Wire shade, length, quantity, and stock to the Shopify variant.
4. Add the basket page on the existing cart contract. Add to basket creates or updates a retail cart. Checkout uses the returned URL.
5. Point the published collection cards and navigation items at those routes. Leave every other unpublished destination as a button.
6. Repeat the cache-isolation tests with a retail response and a professional response.

### Acceptance

- Lint, type checking, unit tests, browser tests, and the production build pass.
- No horizontal overflow at 320, 390, 768, and 1440. Keyboard order, focus, contrast, and 44 pixel targets hold.
- The approved homepage screenshots remain the visual reference. This phase does not restyle that page.
- Public HTML contains retail prices only. A trade-price response sends `private, no-store` and no shared cache.
- Unpublished routes still fail closed. A collection or product with no Shopify record is not given an empty public page.

## Phase 4

Customer Account OAuth, orders, addresses, trade applications, and checkout as both a retail customer and an approved company contact.

## Phase 5

Nuxt Content, after the checks below. Structured data, sitemap, and approved articles. Evaluate a content-only publish path that cannot change infrastructure or application code. Application and infrastructure deploys keep a manual approval.

Before implementing the CMS, validate:

- Nuxt 4 and the `aws-lambda` preset.
- The content database adapter and queries on Lambda, including cold starts.
- GitHub OAuth limited to authorised IKONA personnel.
- Draft isolation and branch protection.
- Media uploads.
- Cache invalidation after publication.
- A secure content-only deployment.

## Phase 6

Shade-match uploads directly to S3, consent, Klaviyo, and analytics. Do not import existing subscribers.

## Phase 7

Performance, accessibility, security, legal approval, DNS inventory, and a controlled cutover with rollback to the signup record.
