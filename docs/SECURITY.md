# Security

HTTPS terminates at CloudFront. HSTS is sent by the production application and by the static-asset response policy, with preload left off. The production content security policy uses a nonce and `strict-dynamic`. It allows `'wasm-unsafe-eval'` so the published editorial collection can open in the browser during client navigation. It does not allow `'unsafe-eval'` or an arbitrary `https:` script source. `style-src` allows `'unsafe-inline'` because Vue and Tailwind emit inline styles. Development turns CSP off so Vite can run.

A nonce and a shared cache cannot be combined. `shared/cache/policy.ts` marks any response whose CSP contains a nonce as `private, no-store`. The Lambda invoke check enforces the same rule. Anonymous HTML can use `s-maxage` only after a hash-based policy is proven and the same test passes without a nonce.

Origin verification compares the CloudFront header with the current secret, then the previous secret, using SHA-256 digests. Verification is off for local development and on in the Lambda environment.

Session cookie names that force a private response are `ikona_session`, `ikona_customer`, `ikona_preview`, `ikona_oauth_state`, `ikona_pkce`, `ikona_id_token`, and `ikona_refresh`. A future consent cookie must not use those names. `Set-Cookie`, preview context, and trade-pricing context also force `no-store`.

OAuth callbacks accept GET and HEAD. The security parameters are `code`, `state`, `error`, and `iss`. Shopify may also send `analytics_trace_id`, which is ignored. Standard `error_description` and `error_uri` values are ignored and are not logged. `iss` must match the discovered OpenID issuer when Shopify declares that support. Duplicate or malformed `code`, `state`, `error`, or `iss` values are rejected. The callback must reject unexpected `redirect` targets. State is stored in an HttpOnly cookie and checked on return. PKCE is required.

CSRF protection is required for later cookie-authenticated browser mutations and is intentionally not enabled in Phase 1, because there is no such form yet. Shopify webhooks, when added, authenticate with the raw-body HMAC and must tolerate retries. They are not CSRF requests.

Logs are JSON. The redaction helper removes cookie, authorization, secret, token, and password fields. The health body contains only `{ "status": "ok" }`. `.env.example` contains names only.

The in-memory rate limiter in `nuxt-security` is off. API Gateway throttles at 25 requests per second with a burst of 50. That limit is per API, not per person, and should be revisited before launch traffic.

The signup newsletter table is not a secret store for this application and must not be read or written.

## Dependency review

`npm audit --omit=dev` was run on Node.js 24.22.3 with npm 11.19.1 during Phase 1B. It exited 1 with 9 moderate findings, and no high or critical findings. All nine are [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) (CWE-405): `minimatch` versions 7.0.0 through 11.0.0 can be made to do excessive work with a crafted glob.

The production copy is the nested `minimatch@10.2.6` at `node_modules/readdir-glob/node_modules/minimatch`. The chain is `nuxt@4.7.0` → `@nuxt/nitro-server@4.7.0` → `nitropack@2.14.0` → `archiver@8.0.0` → `readdir-glob@3.0.0`. `--omit=dev` still reports it because those packages are production dependencies. This application does not pass request input to that glob. It is Nitro's archive tooling.

Two other copies are installed for development tools. `minimatch@3.1.5` is used by ESLint and is below the affected range. `minimatch@11.0.9` is used by TypeScript ESLint, the import plugin, and Nitro's file tracing through `glob` and `@vercel/nft`. Version 11.0.9 is outside the advisory.

`npm audit fix --force` would downgrade Nuxt from 4.7.0 to 4.6.3. That change was not applied.

## Shopify secrets

Private Shopify credentials live in server runtime configuration. They are not in `runtimeConfig.public`, client bundles, URLs, or logs. The Admin API uses the Dev Dashboard client ID and client secret. The server exchanges them for an access token, keeps that token in process memory, and renews it before expiry. The client secret and access token are not written to logs, error messages, or the browser. Customer tokens are encrypted in the HttpOnly session cookies listed above. Log redaction covers cookie, authorization, secret, token, password, verifier, and email fields, including `clientSecret` and `accessToken`. The account routes set `private, no-store`. A session whose cookies would exceed the API Gateway header budget is not stored. Logout must not be logged, because Shopify's end-session URL carries the ID token.
