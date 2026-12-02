# Shopify integration

Phase 1B development integration is complete on the IKONA development store. Catalogue, retail basket, customer login, hosted retail checkout, and professional B2B pricing were validated there on 29 November 2026. The professional eligibility round-trip, from professional to retail and back to professional, passed in one signed-in session. Production Shopify, AWS, and DNS are unchanged. The production readiness gates at the end of this document remain open.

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

Local HTTPS uses mkcert. Run `npm run certs:local` once and allow the system trust prompt. The development server still binds to `https://localhost:3000`. ngrok forwards `https://splashing-enforced-jittery.ngrok-free.dev` to that address, and `NUXT_PUBLIC_SITE_URL` uses the ngrok origin so Shopify can call back. A free ngrok tunnel assigns a new hostname when it restarts; update the site URL, `NUXT_DEV_ALLOWED_HOST`, and the Customer Account API URLs when that happens. `NUXT_DEV_ALLOWED_HOST` is one hostname. It does not turn off the development server host check. The development store domain is `ikona-development.myshopify.com`.

## Environment variables

Names only. Values stay in the local environment or the Lambda secret parameters. None belong in git.

```text
NUXT_PUBLIC_SITE_URL=https://splashing-enforced-jittery.ngrok-free.dev
NUXT_DEV_ALLOWED_HOST=splashing-enforced-jittery.ngrok-free.dev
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

`npm run shopify:professional:plan` reads companies, markets, catalogues, price lists, and the retail catalogue, then writes a gitignored plan. It does not change Shopify. `npm run shopify:professional:apply -- --confirm` applies that unchanged plan only on `ikona-development.myshopify.com` and refuses a plan whose hash no longer matches the store. The approved configuration is in `config/professional-pricing.json`. The development-store configuration has been applied. A later read-only plan requires no further changes.

## Basket

Shopify remains the source for the basket identifier, checkout URL, quantities, unit prices, line totals, discounts, subtotal, and total. The application does not calculate an authoritative merchandise total. Hair-weight totals are informational and are the pack weight multiplied by the Shopify line quantity.

`shared/shopify/basket.ts` maps a Storefront cart into that contract: variant identifier, product handle and title, SKU, colour, length, variant image, shade reference, and hair weight per pack. Buyer country is GB. User errors and warnings are kept. A line that is not for sale, a stock warning, a user error, or a checkout URL that is not HTTPS on a Shopify host marks the basket unavailable. Checkout URLs and cart identifiers are omitted from validation output and redacted if they appear in an error. Checkout is not completed, and no order or payment is created.

The development-store basket command looks up `IK-GW-20-001`, `IK-GW-22-001`, `IK-GW-24-001`, `IK-GW-20-006`, `IK-GW-22-006`, and `IK-GW-24-006` by SKU. It also uses `IK-GW-20-002` when that variant is unavailable. It compares catalogue prices, SKUs, inventory, and Headless publication before and after the baskets.

An anonymous basket is created with Storefront `buyerIdentity.countryCode` set to GB. A signed-in retail basket adds that customer's access token and does not send a company location. The development Storefront token cannot read `CartBuyerIdentity.customer` without the `unauthenticated_read_customers` scope, and that scope is not added in Phase 4A. Shopify confirms the identity when it accepts the change and returns country GB with no purchasing company. An invalid token is rejected, as the 29 November probe recorded. On 1 December 2026 the hosted checkout for a signed-in retail basket showed `hello@ikonahair.com` as the account, with an account menu and no email field. The Storefront response still does not include the customer id. After storefront sign-out, in the same browser and without clearing cookies, hosted checkout showed a guest contact: an empty email field, a Sign in link, and no account menu. The Espresso 20 inch line remained at £375.00. The cart query still cannot show a null customer id. The hosted page is the evidence that the previous identity was not retained. A professional basket is created with `cartCreate` and no lines. Its `buyerIdentity` contains the Customer Account API access token as `customerAccessToken`, the company location Shopify returned for that signed-in customer as `companyLocationId`, and country code GB. The cart is read back before any lines are added. Lines are added only after that read shows the same company location and no user errors. The cart is read again, and a checkout URL is returned only when that second read still has the location, country GB, and line amounts that match the contextual product prices Shopify already returned for those SKUs. `@inContext` buyer and country arguments are ignored for cart operations, so the purchasing context has to be on the cart itself. The token and location stay on the server. A browser-supplied company location is not accepted. Signing out, or a customer with no single ordering location, sends a retail buyer identity. If Shopify still returns a company location or a non-retail line price, the application drops that basket and does not return its checkout URL.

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
| Professional basket and hosted checkout | Passed on 29 November 2026, after the `cartCreate` buyer identity correction. Recorded under Trade pricing. |
| Retail customer after the professional session | Passed on 29 November 2026. `hello@ikonahair.com`, customer ending 5770, signed in. Professional pricing status was Retail. The price response contained 54 rows. The visible Genius Weft variants showed their retail amounts and Retail only. No professional checkout link was visible. The basket response was `retail`, with `eligible: false`, `reason: retail`, and `locationName: null`. No professional checkout URL was returned. Each of the 54 prices was not checked individually, and an existing basket was not restored in this check. |
| Checkout launch readiness | Development-store branding was approved on 1 December 2026. See `docs/design/SHOPIFY-CHECKOUT-BRANDING.md`. Sign-out replaces the cart with an anonymous copy of its merchandise. Shipping configuration, final VAT verification, a test payment, and production Grow compatibility remain outstanding. The development store currently offers free standard delivery and express delivery at £6.99. Those rates are provisional. This development result does not prove the production plan. |

## Phase 4A storefront session, 1 December 2026

These results are a live Shopify customer session on the development store. They are separate from the mocked unit tests and Playwright tests, and from `npm run validate:shopify`, whose `customer-login` check remains not run.

| Check | Result |
| --- | --- |
| Guest basket | Passed. IKONA Genius Weft, Espresso, 20 inch, quantity 1, £375.00. |
| Product return | Failed on the first callback, which landed on `/`. The stored return path was kept only for `/account/dev`. After the correction, sign-in returned to `/products/genius-weft?shade=shade-001&length=20` with Espresso and 20 inch selected. |
| Basket return | Passed after the same correction. Sign-in from `/basket` returned to `/basket`. |
| Basket through sign-in | Passed. The same line, quantity, and £375.00 retail price remained, and checkout was ready. |
| Hosted checkout identity | Passed in an authorised browser. Contact showed `hello@ikonahair.com` with no second sign-in. The summary showed Espresso / 20 inch, quantity 1, £375.00, GBP. Pay now was disabled because the store cannot accept payments. No payment was submitted. |
| Logout | Failed on the first attempt because logout also expired `ikona_basket`. After the correction, logout removed the customer session and left the same retail line with checkout ready. |
| Access-token refresh | Passed. A forced refresh rotated the access token and did not rotate the refresh token. The basket was unchanged. |
| Expired access token | Passed. The stored expiry was moved into the past and the next basket read refreshed the session. The remaining lifetime moved from 3,439 seconds to 3,598 seconds. The line remained. The temporary route used for that check was removed. |
| Customer id on the cart | Not available. `unauthenticated_read_customers` was not added. The signed-in hosted checkout account is the association evidence. |
| Identity after sign-out | Passed on 1 December 2026 in the same browser. Cookies were not cleared. Signed-in checkout showed the account chip for `hello@ikonahair.com`. After storefront sign-out, checkout showed an empty email field and a Sign in link, with no account menu. The Espresso 20 inch line remained at £375.00. Autocomplete did not fill the email. United Kingdom is the retail basket country. |

## Phase 4B account, 1 December 2026

`/account`, `/account/orders`, and `/account/addresses` read and change the signed-in customer through the Customer Account API. No new API permission was added. `customerUpdate` accepts only `firstName` and `lastName`, so email and telephone stay read-only. A UK national telephone is sent as E.164. Shopify rejected `07700 900123`. Address ids and order ids in a path are numeric. The server rebuilds the Shopify id and checks that it belongs to the signed-in customer.

On the development store, the retail customer saved and then cleared both names. Address create, edit, set-as-default, and deletion of a non-default address persisted. Creating an address with the default option selected did not mark it as the default until `customerAddressUpdate` set `defaultAddress: true`. Shopify will not delete the last default address. One address remains: 3 Test Lane, London, SW1A 2AA, United Kingdom, with no telephone. The customer still has no orders. Sign-out left the basket as one Espresso 20 inch pack at £375.00, and the following sign-in restored the empty name and that remaining address.

The customer authentication milestone is complete for the 29 November account flow. Retail basket integration, hosted checkout, and the customer authentication lifecycle are validated on the development store. The development-store B2B catalogue is configured and the professional test customer is associated. Professional sign-in, eligibility, basket creation, and hosted checkout passed in the browser on 29 November 2026. The first mixed basket failed before the `cartCreate` correction, as recorded under Trade pricing. That sequence was not changed again after the successful checkout.

## Trade pricing

Public pages show the retail price. `priceForAudience` returns a professional amount only when the audience is an approved company location and Shopify supplied that amount. It does not multiply the retail price by 0.9. A retail customer cannot opt into the professional amount. `classifyCache` marks trade responses `private, no-store`. Forgetting that flag is treated as a failed isolation check.

The approved control is one B2B market catalogue with a 10% decrease, using the cart buyer identity (`customerAccessToken` and `companyLocationId`). A shared discount code is not the control. The segment-discount fallback has not been implemented.

The approved plan hash was `23ce31a2e8d4284591ad8d268bbc66742e5f4b0d4186801bf46b188d4cff354d`. Apply on 29 November 2026 created the company and price list, then Shopify rejected the market input because a company-location condition accepts either an application level or a list of location IDs, not both. The plan was regenerated without changing the company or price list. Its hash was `84d316d586104e28b2b320865f034c1188ba07233ccb285c1852adc273e65fc9`, and that plan created the market and catalogue. The market condition sends only the specified location ID. Shopify reports the application level as `SPECIFIED`.

The configured resources are:

| Resource | Shopify ID |
| --- | --- |
| Company IKONA Test Salon | `gid://shopify/Company/29148414282` |
| Location IKONA Test Salon UK | `gid://shopify/CompanyLocation/45099090250` |
| Market IKONA Professional UK | `gid://shopify/Market/127653806410` |
| Catalogue IKONA Professional | `gid://shopify/MarketCatalog/216167153994` |
| Price list IKONA Professional prices | `gid://shopify/PriceList/38754189642` |

The market is active, GBP, and limited to that one company location. It has no region condition. The catalogue is an active pricing-only market catalogue for that market: a 10% decrease, no fixed prices, and no separate publication. The location has no payment terms and does not check out to a draft order. The accepted development address is London, EC1A 1BB.

A further read-only plan requires no changes. Its hash is `0320f304c7a1136daf737bb9b8e4a2608c991e4fd099ef7877006010740d257f`. The retail read-back found the same 3 products and 54 variants, with every SKU still at its catalogue price. All three products remain published to Headless publication `gid://shopify/Publication/389252088138`. The previously recorded Genius Weft quantities are unchanged: the six in-stock variants remain at 10 and `IK-GW-20-002` remains at 0. The United Kingdom market was not modified.

`professional@ikonahair.com` is the professional test customer, customer ending 1498. The customer is a contact of IKONA Test Salon with the Ordering only role on IKONA Test Salon UK and no location-admin role. `hello@ikonahair.com` remains a retail customer and has no company contact. The existing market `gid://shopify/Market/127653806410` is still active for that one location, and catalogue `gid://shopify/MarketCatalog/216167153994` still applies the GBP 10% decrease with no fixed prices. Creating the contact used `write_companies`; `write_customers` was not required. The Phase 4D application metafield is specified in `docs/PROFESSIONAL-APPLICATION.md`. The definition exists. One pending application is stored on `hello@ikonahair.com`. It does not grant eligibility or change a price.

Professional eligibility is read for one customer on each private request. The server uses a company location only when the application is approved or absent, that customer has exactly one location, that location has an Ordering role, and the location belongs to the professional market. A pending, declined, or suspended application withholds the location. Several locations, an unreadable check, or a missing confirmation fail closed. Nothing in the encrypted session is treated as lasting proof of eligibility. The 29 November professional customer has no application, so that recorded round-trip is unchanged. This session did not create a new checkout or change a price. `GET /api/professional-prices` is authenticated and `private, no-store`. It returns the retail price and, when Shopify returns one for that location, the professional price. It does not calculate 10% locally. Public catalogue responses stay on the retail Storefront query. The development account page can also create one mixed Genius Weft basket, 20" and 22", through `POST /account/professional-basket`. That route exists only outside production.

On 29 November 2026 the signed-in professional customer, ending 1498, was eligible for IKONA Test Salon UK. Load prices returned the expected contextual Genius Weft amounts: £375.00 / £337.50, £425.00 / £382.50, and £475.00 / £427.50. Create mixed basket returned `not-applied` and did not return a checkout URL. The application had created a retail cart, including the two lines, and then called `cartBuyerIdentityUpdate`. It treated the basket as not applied when `purchasingCompany.location.id` was missing or the checkout URL was empty, and it discarded Shopify's `userErrors`.

A development-store Storefront probe, using a token Shopify does not accept, reproduced that response shape. No cart identifier or checkout URL is recorded here.

`cartCreate` with the two lines and only country GB succeeded. The cart had no purchasing company. The line amounts were £375.00 and £425.00, and the subtotal was £800.00 GBP.

`cartBuyerIdentityUpdate` with that same cart, country GB, the unaccepted token, and `gid://shopify/CompanyLocation/45099090250` still returned the cart. `purchasingCompany` was absent, the amounts stayed at the retail prices, and Shopify returned one user error: field `buyerIdentity.customerAccessToken`, code `INVALID`, message `Customer is invalid`.

`cartCreate` with the same unaccepted token and company location, and no lines, returned no cart and the same user error. An empty cart with only country GB can be created, and its country is GB.

Shopify's headless B2B guide for this API says to pass `customerAccessToken` and `companyLocationId` on `cartCreate`, before products are added. `@inContext` buyer and country arguments do not contextualize a cart. Updating buyer identity after lines exist can leave an invalid cart, and a later cart query does not surface that as a GraphQL error. The Storefront `CartBuyerIdentityInput` for 2026-10 accepts `customerAccessToken`, `companyLocationId`, and `countryCode`. The probe shows Shopify rejected the unaccepted token. The application was also reading that failure only as a missing purchasing company.

The professional basket follows that documented sequence. `cartCreate` receives the session access token, the approved location, and country GB, with no lines. The cart is read back. Lines are added only when that read has the same location, country GB, and no user errors. The cart is read again. The checkout URL is returned only when the second read still has that location and the line amounts match the contextual product prices from `PROFESSIONAL_BUYER_PRICES`. Those prices are Shopify's, not a local 10% calculation. A response that still has retail amounts, a user error, or no purchasing company stays `not-applied` and includes the sanitised user-error messages, warning codes, country, and line amounts. It does not include the access token, cart identifier, or checkout URL. This sequence was left unchanged after the browser check below.

Professional basket creation and hosted checkout passed on 29 November 2026 with `professional@ikonahair.com`, customer ending 1498. The hosted checkout showed company IKONA Test Salon, that customer, and the company delivery address. The lines were IKONA Genius Weft, Espresso, 20", quantity 1 at £337.50, and IKONA Genius Weft, Espresso, 22", quantity 1 at £382.50. The subtotal was £720.00, shipping was free, and the total was £720.00 GBP. An optional purchase order number field was present. Checkout offered pay now rather than deferred payment terms. The development store cannot accept a payment. No payment was submitted and no order was created.

On the same day, after that professional checkout, `hello@ikonahair.com`, customer ending 5770, signed in. The account page showed Retail. Load prices returned 54 rows, and the visible Genius Weft variants showed the retail amounts and Retail only. No professional checkout link was visible. `POST /account/professional-basket` returned `status: retail`, `eligible: false`, `reason: retail`, and `locationName: null`, and it did not return a checkout URL. This check did not confirm every one of the 54 amounts, and it did not restore an existing basket.

`POST /account/professional-validation` is available on the development account page through Run validation. It is disabled in production. The report counts the variants checked, the retail prices that match the catalogue, and the professional results that match the session. For an eligible customer, a professional result matches when Shopify's amount equals a 10% decrease of the catalogue retail amount, exact to a penny. That decrease is a validation assertion. The selling price remains the amount Shopify returned. For a retail customer, a correct professional result is no professional amount. The report lists pricing mismatches and currency mismatches. It records eligibility, whether a browser-supplied company location was rejected, and the Cache-Control values observed on the validation response, the price response, and the homepage while that browser is signed in. It also records the classified anonymous public policy. CloudFront is not deployed, so that observed header is local only.

When the signed-in customer is eligible, Run validation uses the existing basket sequence, changes the Genius Weft 20" quantity from 1 to 2, reads the cart again, and then either restores retail purchasing context or invalidates the basket if Shopify does not return retail amounts. The report says `passed`, `failed`, `restored`, `invalidated`, or `not-run`. It does not return a checkout URL, cart identifier, access token, or session cookie. A checkout URL that Shopify has already issued can still be opened by someone who has it. Stopping the application from returning a URL is a separate fact from Shopify closing that earlier URL. The validation does not retry the hosted checkouts that have already passed.

Run validation passed on 29 November 2026 while `professional@ikonahair.com` still had Ordering only and remained signed in. The report showed 54 variants checked, 54 correct retail prices, 54 correct professional prices, no pricing or currency mismatches, and eligibility `professional`. The supplied company location was rejected and was not used. Basket quantity was `passed`. Basket restoration was `restored`. No checkout URL was returned. The local Cache-Control header was `private, no-store` on the validation response, the price response, and the authenticated homepage. The cookie header was 2,896 bytes of the 8,192 byte budget.

Before that role change, IKONA Test Salon had one contact, `gid://shopify/CompanyContact/12460163402`, for customer ending 1498. Its only assignment was `gid://shopify/CompanyContactRoleAssignment/14538473802`: Ordering only, `gid://shopify/CompanyContactRole/53487468874`, on IKONA Test Salon UK. There was no location-admin assignment. Customer ending 5770 had no company contact profile. After Run validation passed, that single Ordering only assignment was revoked with `companyContactRevokeRole`. A re-read showed the same contact and customer, with no role assignments. The company, market, catalogue, price list, and retail customer were not changed.

The revocation check then passed in the same signed-in session, without a new sign-in. The account page showed Retail. Run validation showed eligibility `retail`, 54 variants checked, 54 catalogue retail prices, 54 professional assertions matching that retail session, and no pricing or currency mismatches. The supplied company location was rejected and was not used. Basket quantity and basket restoration were `not-run`. No checkout URL was returned. Validation, prices, and the authenticated homepage stayed `private, no-store`. The access expiry timestamp was unchanged. The cookie header remained 2,896 bytes of the 8,192 byte budget.

Ordering only was then assigned again with `companyContactAssignRole`. The new assignment is `gid://shopify/CompanyContactRoleAssignment/14538539338`, still Ordering only on IKONA Test Salon UK, and it is the contact's only role. Customer ending 5770 still has no company contact profile. The company, market, catalogue, price list, retail price, and retail customer were unchanged. Shopify issued a new assignment because the revoked assignment cannot be reused. The role is the original Ordering only role, `gid://shopify/CompanyContactRole/53487468874`.

Run validation then passed again in the same signed-in session, without a new sign-in. Eligibility was `professional`. The report showed 54 variants checked, 54 correct retail prices, 54 correct professional prices, and no pricing or currency mismatches. The supplied company location was rejected and was not used. Basket quantity was `passed`. Basket restoration was `restored`. No checkout URL was returned. The local Cache-Control header remained `private, no-store`. The live professional eligibility round-trip is complete: professional, then retail, then professional.

A checkout URL Shopify issued before the role was removed remains a separate observation. The application did not return a checkout URL during either validation. Whether that earlier URL still opens was not tested, and no payment was submitted.

Local security checks, distinct from deployed CloudFront behaviour:

| Check | Local result |
| --- | --- |
| Anonymous and retail professional prices | The price and basket routes require a signed-in session. A retail customer receives no professional amount. A browser company location is not used. |
| Public catalogue prices | The public homepage does not render a Shopify price. A retail audience cannot receive a contextual price. |
| Private responses | Account, basket, and trade-pricing responses are classified `private, no-store`. Run validation also reads the local Cache-Control header. |
| Planned CloudFront separation | The undeployed template forwards no cookies on public HTML and uses the managed caching-disabled policy on `/api`, `/account`, and `/basket`. A cached public response therefore cannot vary by the professional session. This has not been observed on a distribution. The professional desk needs two further private behaviours before any deployment: `/admin/professionals` and `/api/admin/professionals`. Both must forward `Authorization`, cache nothing, and must not use the static response-headers policy that sends `X-Frame-Options: DENY`. The public behaviour stays unchanged. |
| Diagnostics | Validation output is refused if it contains a URL, a cart identifier, an access token, or a session cookie. |

Phase 1B development integration is complete. These production readiness gates remain open:

- Paid Shopify Grow B2B compatibility. A development store does not prove buyer-contextual checkout on a paid Grow subscription, or the same company result on a production Grow shop. Grow is not a confirmed production entitlement.
- Shopify Payments configuration.
- Checkout branding.
- Shipping configuration.
- Final UK VAT verification.
- Test payment and order lifecycle.
- Deployed CloudFront cache isolation. The local Cache-Control checks are not a deployed distribution.
- Previously issued checkout URL revocation. Removing a dedicated location from the professional market has been demonstrated, on the development store, to reprice an already issued checkout to retail. The URL stayed open. The Storefront integration cannot explicitly revoke it, and a displayed retail price is not a completed payment. Production Grow compatibility and a test payment remain launch gates.
- Existing professional basket handling during live role revocation. The revocation validation did not run basket quantity or restoration, because the session was no longer eligible and no professional basket was created.

No production shop, AWS deployment, DNS change, payment, or order was made. Phase 2 has not started.

The automated gate on 29 November 2026 passed 11 unit files and 92 tests, ESLint, Nuxt typecheck, the production build, and the Playwright homepage check. It was repeated after the restoration record and passed the same checks. The earlier Playwright failure was the Nuxt DevTools installation dialog, which is not part of the storefront navigation. The test server now starts with DevTools disabled. The header implementation was not changed. Hosted retail and professional checkouts were not repeated.
