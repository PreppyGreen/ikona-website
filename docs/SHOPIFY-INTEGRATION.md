# Shopify integration

Phase 1B adds a server-side GraphQL client and stops before any live shop call. No development-store credentials were available, so catalogue, basket, login, and pricing results below are not live Shopify results. Do not connect the production shop for this spike.

## API version

The pinned version is `2026-10`. Shopify's versioning table, checked on 28 November 2026, lists it as the latest stable version, released on 1 October 2026 and accessible until 16 October 2027 at 15:00 UTC. Storefront and Admin requests use that version in the URL. The Customer Account API GraphQL URL is taken from `/.well-known/customer-account-api` and is accepted only when it uses API version `2026-10`. The path may be `/customer/api/2026-10/graphql` or `/{shopId}/account/customer/api/2026-10/graphql`.

Operation result types in `shared/shopify/types.ts` are written to match those documents. Generating types from an introspected schema needs a development-store token, so a codegen package is not installed.

`@nuxtjs/shopify` is not used. The browser never receives the private Storefront token, the Admin client secret, an Admin access token, or a customer access token.

## Responsibilities

| API | Module | Credential | Use |
| --- | --- | --- | --- |
| Storefront | `server/services/shopify/storefront.ts` | `Shopify-Storefront-Private-Token` | Products, collections, baskets, buyer-context prices |
| Customer Account | `server/services/shopify/customer-account.ts` | Public client ID and PKCE | Login, identity, refresh, logout |
| Admin | `server/services/shopify/admin.ts` | Client credentials grant, then `X-Shopify-Access-Token` | Read-only company probe |

Requests time out after 8 seconds. GraphQL and token errors keep the HTTP status and Shopify request ID. Response bodies from the token endpoint are not copied into errors. The client secret and access token are not logged. Messages that contain either value are redacted before they can be logged.

## Admin access token

The organisation-owned Dev Dashboard application has no long-lived Admin API token. `shared/shopify/admin-token.ts` posts `grant_type=client_credentials` with the client ID and client secret to `https://{storeDomain}/admin/oauth/access_token`. The scopes stay on the installed application: `read_products`, `read_inventory`, `read_customers`, and `read_companies`. They are not sent in the token request.

The returned `expires_in` value, in seconds, sets the cache expiry. The cache is in memory for the current server process. A token is renewed when less than five minutes of its life remains. Concurrent callers share one token exchange. An Admin GraphQL response with HTTP 401 drops the cached token and retries the query once. A second 401 is returned as a failure. A token-endpoint failure keeps Shopify's error code and a redacted error description. It never includes the client secret or access token.

## Development store setup

Use a Shopify development store. Do not install the app on the production shop and do not buy a subscription as part of this spike.

1. Create the development store and set a United Kingdom market so `@inContext(country: GB)` can return GBP. A store that answers in another currency fails the catalogue check.
2. Add the Headless sales channel and create one storefront.
3. Copy the private Storefront API token. Do not put the public token in this server. The private token needs to read products, inventory, and metafields, and to create carts.
4. In the Customer Account API settings for the Headless storefront `ikona-website-dev`, copy the client ID. Use these public URLs exactly: callback `https://splashing-enforced-jittery.ngrok-free.dev/account/callback`, JavaScript origin `https://splashing-enforced-jittery.ngrok-free.dev`, logout `https://splashing-enforced-jittery.ngrok-free.dev/`. Use the Headless client, not an app client that does not receive a refresh token.
5. In the Shopify Dev Dashboard, create an application owned by the IKONA Hair organisation. Release a version whose Admin API scopes are `read_products`, `read_inventory`, `read_customers`, and `read_companies`, then install that version on the IKONA Development store in the same organisation. Open the app, choose Settings, and copy the Client ID and the Client secret into separate environment variables. The Client secret is not the Client ID. If the secret is hidden, reveal it or rotate it, then copy the new value. Shopify does not show an Admin API access token for this application. The application exchanges the two credentials for a short-lived token. The company query is only a probe. This application does not call `companyCreate`.
6. Generate the session key with `openssl rand -base64 32`. The value must be at least 32 characters. The application hashes it with SHA-256 and uses the digest as an AES-256-GCM key. It is not sent to Shopify.

Local HTTPS uses mkcert. Run `npm run certs:local` once and allow the system trust prompt. The development server still binds to `https://localhost:3000`. ngrok forwards `https://splashing-enforced-jittery.ngrok-free.dev` to that address, and `NUXT_PUBLIC_SITE_URL` uses the ngrok origin so Shopify can call back. A free ngrok tunnel assigns a new hostname when it restarts; update the site URL and the Customer Account API URLs when that happens. The development store domain is `ikona-development.myshopify.com`.

## Environment variables

Names only. Values stay in the local environment or the Lambda secret parameters. None belong in git.

```text
NUXT_PUBLIC_SITE_URL=https://splashing-enforced-jittery.ngrok-free.dev
NUXT_SHOPIFY_STORE_DOMAIN=ikona-development.myshopify.com
NUXT_SHOPIFY_STOREFRONT_PRIVATE_TOKEN=
NUXT_SHOPIFY_ADMIN_CLIENT_ID=
NUXT_SHOPIFY_ADMIN_CLIENT_SECRET=
NUXT_SHOPIFY_CUSTOMER_CLIENT_ID=
NUXT_SHOPIFY_SESSION_KEY=
NUXT_SHOPIFY_PRODUCT_HANDLE=
NUXT_SHOPIFY_COLLECTION_HANDLE=
NUXT_SHOPIFY_METAFIELD_IDENTIFIERS=namespace.key
NUXT_SHOPIFY_VARIANT_ID=
NUXT_SHOPIFY_LIVE_WRITE=
```

The domain must be a `*.myshopify.com` hostname. `LIVE_WRITE` must be exactly `true` before a basket is created, updated, or removed. Leave it unset for a read-only check. Variant IDs are discovered from Shopify by SKU, so `NUXT_SHOPIFY_VARIANT_ID` is not required.

`npm run validate:shopify` runs `node --env-file-if-exists=.env scripts/validate-shopify.ts`. It is read-only unless `NUXT_SHOPIFY_LIVE_WRITE=true` is already in the environment. `NUXT_SHOPIFY_LIVE_WRITE=true npm run validate:shopify:basket` runs the approved development-store basket tests and refuses any other domain before a basket mutation. Node fills only the names that are absent from the process, so a variable already set by CircleCI or AWS takes precedence over `.env`. No dotenv package is involved. Both commands refuse a domain other than `ikona-development.myshopify.com`. The read-only command prints a readiness report and exits 2 until every check has passed. A missing credential does not call Shopify. A missing product or collection handle is reported as outstanding configuration, separately from an authentication failure. An injected test client is labelled `injected-client` and cannot mark the report complete. The basket command exits 2 without a Shopify call when `LIVE_WRITE` is not `true`.

## Catalogue

`PRODUCT_BY_HANDLE` and `COLLECTION_BY_HANDLE` request the product, its variants, shade and length options, metafields, GBP prices, `availableForSale`, `quantityAvailable`, and images. A Colour option is read as the shade. Shopify remains the source. The mapper does not invent a price, a shade code, or a stock count. A variant page that is truncated at 100 is a failed check, not a complete catalogue. Missing photography is reported as outstanding content, separately from an API failure.

`npm run shopify:catalogue:plan` reads the IKONA development store and writes a gitignored plan. It does not change Shopify. `npm run shopify:catalogue:apply -- --confirm` applies that unchanged plan and is not part of a normal check. `npm run shopify:imagery:plan` and `npm run shopify:imagery:apply -- --confirm` add development imagery and publish the managed catalogue to Ikona Development Headless only. The catalogue files in `config/catalogue/` contain no credentials. A development-store catalogue is not proof of Shopify Grow.

## Basket

Shopify remains the source for the basket identifier, checkout URL, quantities, unit prices, line totals, discounts, subtotal, and total. The application does not calculate an authoritative merchandise total. Hair-weight totals are informational and are the pack weight multiplied by the Shopify line quantity.

`shared/shopify/basket.ts` maps a Storefront cart into that contract: variant identifier, product handle and title, SKU, colour, length, variant image, shade reference, and hair weight per pack. Buyer country is GB. User errors and warnings are kept. A line that is not for sale, a stock warning, a user error, or a checkout URL that is not HTTPS on a Shopify host marks the basket unavailable. Checkout URLs and cart identifiers are omitted from validation output and redacted if they appear in an error. Checkout is not completed, and no order or payment is created.

The development-store basket command looks up `IK-GW-20-001`, `IK-GW-22-001`, `IK-GW-24-001`, `IK-GW-20-006`, `IK-GW-22-006`, and `IK-GW-24-006` by SKU. It also uses `IK-GW-20-002` when that variant is unavailable. It compares catalogue prices, SKUs, inventory, and Headless publication before and after the baskets.

An anonymous basket is created with Storefront `buyerIdentity.countryCode` set to GB. Associating that basket with a signed-in customer later uses Storefront `cartBuyerIdentityUpdate` and the Customer Account API access token as `customerAccessToken`. The token stays in the encrypted server cookie and is not given to the browser. `companyLocationId` is the separate professional-pricing control and is not set during customer authentication. That association has not been implemented.

`NUXT_PUBLIC_ACCOUNT_DEV_UI=true` enables `/account/dev` for a local authentication check. The page stays disabled when `NUXT_PUBLIC_ENVIRONMENT` is `production`, even if the flag is set. It is not part of the storefront design.

## Customer authentication

`GET /account/login` discovers the OpenID endpoints, stores `state` and an encrypted PKCE verifier in HttpOnly cookies, and redirects to Shopify. The callback is `GET /account/callback`. OAuth requires `code` and `state` on success, and `error` with optional `error_description` and `error_uri` on failure. Shopify also appends `analytics_trace_id` and, because its discovery document sets `authorization_response_iss_parameter_supported`, the issuer parameter `iss`. `analytics_trace_id` is optional metadata: it is ignored and is not used for authentication, authorisation, or the session. `iss` is compared with the discovered OpenID issuer and is not used as the customer identity. Duplicate or malformed `code`, `state`, `error`, and `iss` values are rejected, as is any other parameter. The callback checks `state` with a hash comparison and exchanges the code with the verifier. The ID token is accepted only after its RS256 signature is checked against the discovered JWKS and its issuer, audience, expiry, and nonce match. The customer identifier still comes from the Customer Account API. Unverified ID token claims are not used as an authentication decision. The login transaction cookies are cleared after the callback so the same state cannot be replayed. SameSite is `Lax` because the Shopify redirect is a cross-site navigation; `Strict` would drop the state cookie. Cookies are HttpOnly, and `Secure` when the site URL is HTTPS.

Tokens are encrypted into `ikona_session`, `ikona_refresh`, `ikona_id_token`, and `ikona_customer`. Those names already force `private, no-store`. `GET /account/session` refreshes an expired access token when a refresh token exists. A Headless client receives that refresh token. An app client does not, and the session route then asks the browser to sign in again. `GET /account/logout` clears the cookies and redirects to Shopify's end-session endpoint. The logout URL contains `id_token_hint` because Shopify requires it. Do not log that URL.

API Gateway HTTP APIs reject a request when the request line and headers together exceed 10 KB. Session cookies must fit in 8 KB so the remaining headers have room, and each cookie must stay within 4,096 bytes. A session that does not fit is discarded.

A signed-in development-store browser session measured `ikona_session` at 1,004 bytes, `ikona_refresh` at 105 bytes, `ikona_id_token` at 1,679 bytes, and `ikona_customer` at 105 bytes. The Cookie header for those four cookies was 2,907 bytes. The request line and headers for `GET /account/dev-status` were 3,865 bytes. All four limits were met, so the encrypted cookie session remains suitable and no server-side session store is required.

The planned CloudFront private origin policy forwards every cookie to `/account` and `/account/*` and uses the managed caching-disabled policy. Public HTML forwards no cookies, so a public page can stay cacheable while the browser keeps the session for the account routes. The callback policy forwards `code`, `state`, `error`, and `iss`. It does not forward `analytics_trace_id`, which the application ignores. This template change has not been deployed.

## Browser authentication results

These results are from the IKONA development store through the configured ngrok tunnel on 29 November 2026. `npm run validate:shopify` does not perform this browser session, so its `customer-login` check remains not run.

| Check | Result |
| --- | --- |
| Sign-in, callback, PKCE, state, issuer, and session | Passed. The development page showed signed in, customer ending 5770, an email address, no addresses, and no orders. |
| Customer name | The Customer Account API returned no first or last name. The customer profile is incomplete. It was not modified. |
| Reload and navigation | Passed. The same session was still signed in after a reload and after opening the homepage and returning. |
| Access-token refresh | Passed. A forced refresh replaced the access token and moved expiry from 20:44:58Z to 20:48:08Z. The same profile was readable afterwards. |
| Refresh-token rotation | Not observed. Shopify returned the existing refresh token, and the application kept it. |
| Logout | Passed. The response was a 302 to Shopify's logout endpoint with `id_token_hint` and a post-logout path of `/`. All six authentication cookies were cleared. The next account status was signed out. |
| Reauthentication | Passed. After logout, a new sign-in completed. The callback returned `302` to `/account/dev` with `private, no-store`, stored a new session, and cleared the login transaction cookies. The following account status was signed in. |
| Cache policy | Passed for account responses: `private, no-store`. While the session cookie was present, the homepage was also `private, no-store`. After logout it returned to the public policy. |
| Hosted checkout browser validation | Passed. The expanded order summary showed IKONA Genius Weft, Espresso, 20", quantity 1, the shade-specific product image, a £375.00 subtotal, GBP, and a £375.00 total before shipping. The checkout also showed IKONA Development, United Kingdom as the delivery country, and contact and delivery address fields. No payment was submitted and no order was created. |
| Checkout launch readiness | Not started. Checkout branding, shipping configuration, final VAT verification, and a test payment remain future launch-readiness tasks. |

The customer authentication milestone is complete. Retail basket integration, hosted checkout, and the customer authentication lifecycle are validated on the development store. Professional account configuration and pricing have not started.

## Trade pricing

Public pages show the retail price. `priceForAudience` returns a professional amount only when the audience is an approved company location and Shopify supplied that amount. It does not multiply the retail price by 0.9. A retail customer cannot opt into the professional amount. `classifyCache` marks trade responses `private, no-store`. Forgetting that flag is treated as a failed isolation check.

The proposed control is one B2B market catalogue with a 10% adjustment, using the cart buyer identity (`customerAccessToken` and `companyLocationId`). A shared discount code is not the control. The fallback is an automatic discount for an approved customer segment, applied by Shopify at cart and checkout rather than as the product price. Neither approach has been executed.

A development store cannot prove Shopify Payments, buyer-contextual checkout on the paid Grow plan, or `companyCreate` on a production Grow shop. `companyCreate` remains an admin task if the production plan cannot call it. Grow is still the proposed plan, not a confirmed one.
