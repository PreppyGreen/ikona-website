# Security

HTTPS terminates at CloudFront. HSTS is sent by the production application and by the static-asset response policy, with preload left off. The production content security policy uses a nonce and `strict-dynamic`. It does not allow `unsafe-eval` or an arbitrary `https:` script source. `style-src` allows `'unsafe-inline'` because Vue and Tailwind emit inline styles. Development turns CSP off so Vite can run.

A nonce and a shared cache cannot be combined. `shared/cache/policy.ts` marks any response whose CSP contains a nonce as `private, no-store`. The Lambda invoke check enforces the same rule. Anonymous HTML can use `s-maxage` only after a hash-based policy is proven and the same test passes without a nonce.

Origin verification compares the CloudFront header with the current secret, then the previous secret, using SHA-256 digests. Verification is off for local development and on in the Lambda environment.

Session cookie names that force a private response are `ikona_session`, `ikona_customer`, `ikona_preview`, `ikona_oauth_state`, `ikona_pkce`, `ikona_id_token`, and `ikona_refresh`. A future consent cookie must not use those names. `Set-Cookie`, preview context, and trade-pricing context also force `no-store`.

OAuth callbacks accept GET and HEAD and the query keys `code`, `state`, and `error`. The callback must reject unexpected `redirect` targets. State is stored in an HttpOnly cookie and checked on return. PKCE is required.

CSRF protection is required for later cookie-authenticated browser mutations and is intentionally not enabled in Phase 1, because there is no such form yet. Shopify webhooks, when added, authenticate with the raw-body HMAC and must tolerate retries. They are not CSRF requests.

Logs are JSON. The redaction helper removes cookie, authorization, secret, token, and password fields. The health body contains only `{ "status": "ok" }`. `.env.example` contains names only.

The in-memory rate limiter in `nuxt-security` is off. API Gateway throttles at 25 requests per second with a burst of 50. That limit is per API, not per person, and should be revisited before launch traffic.

The signup newsletter table is not a secret store for this application and must not be read or written.
