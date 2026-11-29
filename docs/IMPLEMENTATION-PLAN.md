# Implementation plan

Phase 1, this repository state, is the local foundation. Later phases start only after an explicit approval.

## Phase 1

Documentation, Cursor rules, Nuxt 4.7 shell, design tokens, health endpoint, cache and origin controls, Vitest, Playwright, the Lambda invoke check, SAM templates, and CircleCI. No deploy and no Shopify connection.

## Phase 1B

The server-side client, OAuth routes, cache isolation, and `npm run validate:shopify` are in place. The command loads `.env` without overriding variables already in the process. A read-only call to the IKONA development store accepted the Storefront token, confirmed GBP for GB, and accepted Customer Account API discovery. Admin client-credentials authentication has not succeeded, so company and scope checks have not run. No product, collection, basket, login, or trade-price check has been completed. Mocked responses are not recorded as live results. A development store result is not proof of Shopify Grow. Do not connect the production store for this spike.

## Phase 2

Approved logo, fonts, photography, and the real homepage. Still no empty catalogue routes.

## Phase 3

Collections, product pages, and the basket, after Phase 1B. Prices come from Shopify. Repeat the cache-isolation tests so a trade price cannot enter a public response.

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
