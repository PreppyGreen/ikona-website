# SEO strategy

The Phase 1 shell sends `noindex, nofollow` and `public/robots.txt` disallows every crawler. Phase 5 builds the production metadata, canonical URLs, Open Graph data, sitemap, robots output, and structured data, and leaves that production index switch off. Development and UAT stay out of search indexes. Public indexing waits for the production-launch approval. A draft can be previewed in private. It stays out of public routes, search results, the sitemap, public API responses, and publicly accessible content assets.

Published pages need a title, description, canonical URL, Open Graph data, and server-rendered copy. Unknown URLs return 404. Accounts, basket, internal search, previews, drafts, UAT, and duplicate filter URLs stay out of the index. Filter URLs should use one query key, such as `shade=ash,mocha`, because API Gateway payload 2.0 joins repeated keys with commas.

JSON-LD, when the content exists, covers Organization, WebSite, Product or ProductGroup, Offer, BreadcrumbList, and Article. Do not mark up prices that are not coming from Shopify, and do not mark up reviews that have not been supplied.

The shop and the journal stay on `ikonahair.com`. UAT uses `X-Robots-Tag: noindex`, basic authentication, and a separate Shopify store. It is not submitted to Search Console. UAT deployment waits until Phase 5 is accepted. Merchant Center waits until the catalogue and feed are real.

Core Web Vitals targets for field data at the 75th percentile are LCP 2.5s, INP 200ms, and CLS 0.1. The hero, when it exists, is prioritised. Images need dimensions. Third-party scripts stay limited.
