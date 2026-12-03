# ADR 0003: Editorial CMS

## Status

Accepted for Phase 5. Nuxt Content 3.17.0 and Nuxt Studio 1.8.2 are installed. Phase 5A is accepted. Phase 5B is accepted as the local CMS foundation. Phase 5C is visually approved and complete. Phase 5D drafts are private. Phase 5F visually approves Hair Quality, the Length Guide, Extension Methods, Our Story, and Professional Access. That approval does not publish them. Nuxt Studio is not fully operational. Phase 5 comes before any UAT deployment.

## Context

The journal needs an editor workflow without copying Shopify products into another database.

## Options

- Nuxt Content and Nuxt Studio.
- Storyblok.
- Shopify blogs and metaobjects for long-form pages.

## Choice

Nuxt Content and Nuxt Studio. Product specifications stay in Shopify metafields and metaobjects. Storyblok is deferred.

## Consequences

Publication goes through Git until a controlled content-only pipeline is proven. That pipeline must not deploy infrastructure or application code. Application and infrastructure changes keep a manual production approval. Technical CMS, template, schema, and SEO work is not blocked by missing commercial copy. A draft can be authored and privately previewed, and it stays out of public routes, search results, the sitemap, public API responses, and publicly accessible content assets. Development and UAT stay out of search indexes while the production SEO output is built. Public indexing waits for the production-launch approval.

Before implementation, validate Nuxt 4 on `aws-lambda`, the content adapter on Lambda, GitHub OAuth for authorised staff, draft isolation, branch protection, media uploads, cache invalidation, and content-only deployment.

## Dependencies

ADR 0001. Approved editorial copy, which does not exist yet.
