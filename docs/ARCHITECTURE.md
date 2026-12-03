# Architecture

Nuxt 4.7 renders the site with the bundled Nitro 2 server. The production preset is `aws-lambda`, streaming off. Node.js 24 is the runtime for local commands, CircleCI, and Lambda.

```text
Route 53 (unchanged in Phase 1)
  -> CloudFront
       -> private S3 with origin access control for /_nuxt/* and public files
       -> API Gateway HTTP API payload 2.0
            -> Lambda, buffered Nitro, eu-west-2
                 -> Shopify and, later, Nuxt Content
```

The certificate and the CloudFront alarms are separate stacks in `us-east-1`. The website stack is `eu-west-2`. Neither stack creates DNS records.

Public pages are anonymous. Account, basket, search, preview, and `/api` responses are `private, no-store`. A content-security-policy nonce makes a response uncacheable, because a shared CloudFront object would publish that nonce. Hashed assets do not need a nonce and can be cached for a year.

Shopify is reached only from `server/services/shopify`. Storefront, Customer Account, and Admin calls are separate modules. The pinned API version is `2026-10`. Customer tokens are encrypted into HttpOnly cookies. Checkout is the Shopify `checkoutUrl`. Phase 1B does not call a shop until development-store credentials are supplied, and a development store does not prove the Grow subscription.

Nuxt Content 3.17.0 and Nuxt Studio 1.8.2 are installed. Phase 5B is accepted as the local CMS foundation. Phase 5C is visually approved and complete. Phase 5D drafts are private. Phase 5F visually approves Hair Quality, the Length Guide, Extension Methods, Our Story, and Professional Access. That approval does not publish them. Nuxt Studio is not fully operational and is not a publication path. Storyblok is deferred. DynamoDB is not part of this system. The signup newsletter table is an existing system and is left alone.

Lambda memory is not shared. Do not store sessions or rate-limit counters in memory and expect them to be global.
