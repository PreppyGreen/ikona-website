# SEO strategy

The Phase 1 shell sends `noindex, nofollow, noarchive` and `public/robots.txt` disallows every crawler. There is no sitemap. Indexing stays off unless the environment is `live`, `NUXT_PUBLIC_INDEX_LIVE` is exactly `true`, and the site URL is not a UAT host. A request for `uat.ikonahair.com` stays non-indexable even if those are set. Canonical and Open Graph URLs are omitted for a UAT site URL. Basic authentication is not enabled on UAT. CloudFront serves `/robots.txt` from the asset bucket; the Lambda handler does not. Deployed header and cache checks remain outstanding until a deployment is approved. See `docs/READINESS.md`.

Published pages need a title, description, canonical URL, Open Graph data, and server-rendered copy. Unknown URLs return 404. Accounts, basket, internal search, previews, drafts, UAT, and duplicate filter URLs stay out of the index. Filter URLs should use one query key, such as `shade=ash,mocha`, because API Gateway payload 2.0 joins repeated keys with commas.

JSON-LD, when the content exists, covers Organization, WebSite, Product or ProductGroup, Offer, BreadcrumbList, and Article. Do not mark up prices that are not coming from Shopify, and do not mark up reviews that have not been supplied.

The shop and the journal stay on `ikonahair.com`. UAT uses `X-Robots-Tag: noindex, nofollow, noarchive` and a separate Shopify store. It is not submitted to Search Console. Basic authentication is available in the template and is switched off in the UAT parameters. Do not enable it without a separate approval. Merchant Center waits until the catalogue and feed are real.

Core Web Vitals targets for field data at the 75th percentile are LCP 2.5s, INP 200ms, and CLS 0.1. The hero, when it exists, is prioritised. Images need dimensions. Third-party scripts stay limited.
