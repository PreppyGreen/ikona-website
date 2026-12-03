# Implementation plan

Phase 2B is complete. The homepage design is frozen. Phase 3A is approved and frozen. The screenshots in `docs/design/review/phase-3a-final/` are the shop and collection visual baseline. Earlier sets in `docs/design/review/phase-3a/` and `docs/design/review/phase-3a-refinement/` stay in place. Do not change that shop or collection layout, photography, spacing, or typography without a new approval. Phase 3B is complete. Phase 3C is complete and frozen. The basket page, basket drawer, and responsive header in `docs/design/review/phase-3c-refinement/` and `docs/design/review/phase-3c-acceptance/` are the visual baseline. Do not change that layout, photography, colour, or typography without a new approval. Phase 3D is complete. Phase 4 is divided into 4A–4F. Phase 4A is closed. Phase 4B is complete. The account screenshots in `docs/design/review/phase-4b/` are the frozen visual baseline. Do not change that account layout, colour, or typography without a new approval. Phase 4C is closed. Do not start 4D, 4E, or 4F without a separate approval.

## Delivery sequence

Revised on 2 December 2026. Content and SEO come before any UAT deployment. Phase 4E.4 is accepted and committed as `95da68e`. This revision does not start the next phase, deploy AWS, change DNS, or connect production Shopify.

1. Phase 4E.4 is complete.
2. Phase 4E.5 is visually accepted. Phase 4 development is closed.
3. Phase 5A is accepted. Phase 5B is accepted as the local CMS foundation. Nuxt Studio is not fully operational. Phase 5C is visually approved and complete. Phase 5D drafts remain private. Phase 5F visually approves Hair Quality, the Length Guide, Extension Methods, Our Story, Professional Access, and `/professionals` at 320, 390, 768, and 1440px. `docs/design/review/phase-5f/` is that baseline. Content and publication are not approved. Phase 5G has not started. Accept Phase 5 before deployment.
4. Deploy the completed website to UAT on AWS.
5. Complete UAT acceptance, marketing integrations, and analytics.
6. Complete production readiness and launch.

Phase 4 development is closed. Phase 4E.6 and Phase 4F stay closed and do not reopen Phase 4. The Shopify, professional-pricing, payment-enforcement, and two-account launch gates stay open through production readiness. Development and UAT remain out of search indexes. Production SEO can be built while the index switch stays off.

## Phase 1

Documentation, Cursor rules, Nuxt 4.7 shell, design tokens, health endpoint, cache and origin controls, Vitest, Playwright, the Lambda invoke check, SAM templates, and CircleCI. No deploy and no Shopify connection.

## Phase 1B

Development-store integration is recorded in `docs/SHOPIFY-INTEGRATION.md`. The store is `ikona-development.myshopify.com`, API `2026-10`. Injected test clients and unit fixtures are not live results. A development-store result is not proof of Shopify Grow. Production Shopify, AWS, and DNS are unchanged.

Completed on the development store:

- Admin client-credentials authentication. A live read-only `npm run validate:shopify` report records `admin-authentication`, `admin-currency`, and `admin-permissions` as passed. The token is not stored in the report. Granted scopes included `read_products`, `read_inventory`, `read_customers`, and `read_companies`.
- Storefront authentication and GBP for GB. The same report records `storefront-authentication`, `store-currency`, `catalogue-product`, `catalogue-imagery`, `catalogue-metafields`, and `catalogue-collection` as passed.
- Catalogue provisioning. The managed catalogue is 3 products and 54 variants, published to the Ikona Development Headless publication. A later read-only professional plan found the same 3 products and 54 variants, with retail SKUs still at the catalogue amounts. A read-only `npm run shopify:catalogue:plan` returned no operations and no conflicts. That plan would create a missing collection, so these handles are present: products `genius-weft`, `nano-extensions`, and `invisi-tapes`; collections `hair-extensions`, `genius-wefts`, `nano-extensions`, and `invisi-tapes`. `frontpage` is unmanaged. Product descriptions and some photography are still empty. Shade names and shade photographs remain provisional.
- Retail basket and hosted checkout handover, 29 November 2026. The browser checkout showed IKONA Genius Weft, Espresso, 20 inch, quantity 1, GBP, and the shade-specific image. No payment was submitted and no order was created. This is separate from the read-only validation command, whose `basket` check stays `not-run` unless the development live-write guard is set.
- Customer authentication, 29 November 2026, through the ngrok browser session. Sign-in, callback, PKCE, state, issuer, reload, access-token refresh, logout, and reauthentication passed. The customer profile has no first or last name. Refresh-token rotation was not observed. The automated `customer-login` check stays `not-run` because `npm run validate:shopify` does not perform that browser session.

Development-store professional pricing was also exercised on 29 November 2026: contextual prices, a hosted professional checkout, and the eligibility round-trip from professional to retail and back. The selling prices were the amounts Shopify returned. That evidence does not prove paid Shopify Grow, and `npm run validate:shopify` still leaves `professional-pricing` and `grow-compatibility` as `not-run`. Production Grow compatibility, Shopify Payments, checkout branding, shipping configuration, final VAT verification, and a test payment remain outstanding. None of those gates is a prerequisite for the retail shop.

## Phase 2

Phase 2A is the design system. Phase 2B is complete. It freezes the homepage and the shared header and footer. The approved screenshots in `docs/design/review/phase-2c/` are the visual regression references for 320, 390, 768 and 1440 pixels. They stay in place. A later visual change needs a new approval before those files are replaced. The official commercial photography, verified shade names, legal pages, and newsletter integration are still outstanding. Journal routes stay unpublished. The customer account is complete in Phase 4B and its screenshots are frozen. The basket route is private. Shop and collection routes are published in Phase 3A and are frozen. Product routes are Phase 3B.

Phase 2B does not launch the site. It does not deploy, change AWS, or change Shopify.

Technical acceptance, 30 November 2026:

- Lint, type checking, unit tests, browser tests, and the production build passed.
- At 320, 390, 768 and 1440 the homepage has no horizontal overflow.
- Keyboard order starts at Skip to content. Focus is a 2 pixel outline, offset by 3 pixels. Header controls on burgundy use champagne.
- Header utility icons are 30 pixels inside 44 pixel buttons. Primary actions and the focused skip link meet 44 pixels. Desktop navigation labels are 44 pixels high. The shortest label, Shop, is narrower than 44 pixels and remains as approved.
- Hover is limited to a fine pointer: navigation underline, champagne button lightening, collection image scale, and footer social fill.
- Every homepage image has width and height. The hero uses `picture` and `fetchpriority="high"`. Shade images are WebP with `srcset` and `sizes`. Later images are lazy. Display ratios are reserved, so the layout does not wait on the file.
- On 30 November 2026, public HTML did not link to `/shop`, `/journal`, `/account`, or `/basket`. Phase 3A later added links to `/shop` and the published collection routes. Phase 3C publishes `/basket` as a private page. Journal stays unpublished. Phase 4B publishes the customer account, and `docs/design/review/phase-4b/` is its frozen visual baseline.

## Phase 3

Phase 3A is approved and frozen. Phase 3B is complete. Phase 3C is complete and frozen. The basket page, basket drawer, and responsive header in `docs/design/review/phase-3c-refinement/` and `docs/design/review/phase-3c-acceptance/` are the visual baseline. Do not change that layout, photography, colour, or typography without a new approval. Phase 3D is complete. Phase 4 is divided into 4A–4F. Phase 4A is closed. Phase 4B is complete and frozen. Do not change that account layout without a new approval. Phase 4C is closed. Do not start 4D, 4E, or 4F without a separate approval. Do not deploy, change AWS, or change production Shopify.

The homepage visual design stays frozen. Shop and collection links may be added to the existing header and homepage cards once those routes exist. Layout, photography, colour, and typography on the homepage stay as approved.

Shopify on `ikona-development.myshopify.com` is the commerce source. Public pages show retail GBP amounts returned for GB. The repository must not hard-code a selling price or calculate a professional price. Provisional development imagery and shade names stay labelled as provisional. Final commercial photography is not required to begin.

A missing Shopify record and a Shopify API failure are different outcomes. A handle the store does not have is a 404 and fails closed. A timeout, an HTTP error, or an unavailable API shows an error state and does not pretend the catalogue is empty.

### Phase 3A — Shop and collection pages

Approved on 30 November 2026. The shop entrance and the four collection pages are frozen. `docs/design/review/phase-3a-final/` is the visual baseline. The earlier sets in `docs/design/review/phase-3a/` and `docs/design/review/phase-3a-refinement/` stay in place. This milestone publishes the retail catalogue listing only.

#### Routes

| Route | Shopify handle | Role |
| --- | --- | --- |
| `/shop` | None | Editorial shop entrance. It does not list products. |
| `/collections/hair-extensions` | `hair-extensions` | Canonical listing of all three products. |
| `/collections/genius-wefts` | `genius-wefts` | Genius Weft only. |
| `/collections/nano-extensions` | `nano-extensions` | Nanos only. The frozen homepage label remains “Nanos”. |
| `/collections/invisi-tapes` | `invisi-tapes` | Invisi Tapes only. |

The first implementation reads these handles from the Storefront API before the routes are published. The read-only catalogue plan already found them present. A later read that does not find a handle omits that route.

Product URLs are `/products/genius-weft`, `/products/nano-extensions`, and `/products/invisi-tapes`. Phase 3B publishes those pages and links View product to them. 3A is not a finished shopping journey on its own.

#### Canonical URLs

`/shop` and `/collections/hair-extensions` must not be two copies of the same product grid.

- `/shop` is the only editorial entrance. Its canonical URL is `/shop`. It links to the three method collections and to the all-extensions collection. It has no product grid.
- `/collections/hair-extensions` is the only URL that lists all three products. Its canonical URL is itself.
- Each method collection is canonical to itself and lists one product.
- Collection pages do not add sort or filter query strings. A later filter must canonicalise back to the clean collection URL.
- The global `noindex` stays until publication is approved. Titles and canonicals are still set.

#### Page layouts

Shared chrome stays the frozen header and footer. Pages use `ikona-container`, ivory, one H1, and `IkonaSectionHeading`.

`/shop`, desktop and mobile:

- Eyebrow “The collection”.
- H1 “Discover your perfect extensions”. The page is an entrance, not a second catalogue and not a copy of the homepage card row.
- Introduction: “Three signature extension methods. Beautiful length, effortless volume and a look that's unmistakably yours.”
- A burgundy “Shop all extensions” button to `/collections/hair-extensions`.
- Three method bands. Each uses the homepage photograph, the approved one-line introduction, and a text link. The photograph is also a link to that collection. There is no “Method” eyebrow. From 48rem the photograph and text sit side by side and alternate. Below 48rem they stack. Photographs keep a 4:5 frame. Their width is capped at 27.2rem so the desktop height stays about 544 pixels without a fixed-height crop.

`/collections/hair-extensions`:

- Eyebrow “Shop”, with a small breadcrumb.
- H1 “All hair extensions”. The approved customer-facing name is used. The Shopify collection title stays in the data.
- Introduction: “Discover the IKONA collection. Three signature extension methods, each designed to bring beautiful length, volume and effortless confidence.” The development store’s Genius Wefts collection description is the placeholder “Genius weft collection description”, so it is not shown as the introduction.
- Three product cards in the homepage method order.
- One column below 48rem, two columns from 48rem, and three columns from 64rem. Card titles, descriptions, prices and actions share a consistent row height.
- No filter bar, sort control, or pagination. The card data can later accept a shade or length constraint without adding that interface now.

A method collection with one product uses an editorial introduction and a 4:5 photograph beside the product details from 48rem. The same 27.2rem width cap keeps it from becoming a full-width banner. Below 48rem the photograph stacks above the details. The product heading uses the H2 size. The collection introduction is not repeated in the product details when it is the same sentence. If Shopify later returns more than one product, that page uses the same grid as the all-extensions collection.

#### Product card

One card represents one product, never one variant. Three cards cover the catalogue, not 54.

Each card contains:

- The existing development lifestyle photograph at 4:5, with square corners. Alternative text keeps the provisional wording. A missing photograph uses the design-system empty frame, “Photograph to be supplied”.
- Product name from Shopify.
- Short description. Use the Shopify description when it exists. Until then, the method collections may reuse the three approved homepage lines. Do not write a new specification.
- Starting price on one line, “From £375.00” when that is the amount Shopify returned. If any variant can be bought, the amount is the lowest available GBP variant. If every variant is unavailable, the amount is still the lowest GBP variant Shopify returned, and “Currently unavailable” is a separate line. A truncated variant list does not set the price. No amount from `config/catalogue/products.json` is rendered.
- Shade previews for the distinct shades, using `IkonaShadeImage`. All six share one equal-width row from 320 pixels upward. An unavailable shade keeps its texture and is marked with a diagonal line. Its accessible name includes “unavailable”. The summary is “6 shades”, “6 shades · 2 currently available”, or “6 shades · All currently unavailable”, using the live counts. An unavailable swatch uses an ivory and espresso diagonal line. The summary sits under the row. The previews are not selection controls.
- Lengths as one line, “20″ · 22″ · 24″”, with an accessible “20 inch, 22 inch and 24 inch”. The line does not repeat “unavailable”.
- Pack weight as “85 g per pack” or “50 g per pack”.
- One burgundy “View product” button. It opens a dialog until the product route is published. The card is not a link to `/products/{handle}`. On a desktop row the buttons align.

The card is quiet: ivory, no shadow, no radius. It reuses `IkonaShadeImage` and the burgundy `IkonaButton`. It does not gain a hard-coded price.

Pack weight is the Shopify product metafield `custom.hair_weight`, type `weight`, storefront access `PUBLIC_READ`. A read-only Storefront query on 30 November 2026 returned it for all three products: Genius Weft `{"value":85.0,"unit":"GRAMS"}`, Nanos and Invisi Tapes `{"value":50.0,"unit":"GRAMS"}`. The first collection query did not ask for this field, which is why the weight looked missing. The retail query now requests it. `config/catalogue/products.json` is used only when Shopify does not return a readable whole-gram weight. That fallback is labelled `catalogue` on the catalogue response and is not a price. Shopify configuration was not changed.

#### Visual acceptance

Review at 320, 390, 768, and 1440 pixels before 3A is accepted:

- `/shop` reads as an editorial entrance. It contains three method bands and no product prices.
- `/collections/hair-extensions` shows three product cards. Below 48rem there is one column, from 48rem two, and from 64rem three.
- Each method collection shows one prominent product, not a single card in an empty grid.
- Shade names remain readable. Prices are the Shopify “From” amounts. No variant is given its own card.
- No horizontal overflow. Focus outlines and 44 pixel targets match the homepage.
- The homepage screenshots in `docs/design/review/phase-2c/` still match. Header and homepage links may be added. The frames, type, and colour do not change.
- A missing collection is a 404. A failed Shopify request shows an error, not an empty shop.

Refinement checks, 30 November 2026: lint, type checking, 117 unit tests, 4 Playwright tests, and the production build passed. Playwright confirmed six shade previews on one row at the desktop width and at 320 pixels, a Shopify price on the unavailable product, and no product-route links.

Final polish checks, 30 November 2026: lint, type checking, 118 unit tests, 4 Playwright tests, and the production build passed. Shop and collection photographs use a 4:5 frame, 435 by 544 pixels at 1440. Product-card spacing matches the approved gaps. Prices, shade rows and actions align at 768 and 1440. Mobile cards use those gaps without reserved row space. Six shade previews stay on one row. There is no horizontal overflow at 320, 390, 768 or 1440. Homepage browser checks still passed. Final images are in `docs/design/review/phase-3a-final/`.

### Phase 3B — Product detail pages

Complete. Regression checks on 1 December 2026 passed: lint, type checking, unit tests, Playwright, and the production build. The review sets remain in `docs/design/review/phase-3b/`, `docs/design/review/phase-3b-refinement/`, and `docs/design/review/phase-3b-final/`.

Publish `/products/genius-weft`, `/products/nano-extensions`, and `/products/invisi-tapes`, confirmed against the Storefront handles. The page is implemented for those three development-store products.

The gallery opens on the development lifestyle photograph. Shade selection updates the swatch and the shade thumbnail. The shade photograph replaces the hero only when the shopper chooses that thumbnail. Shade files stay at their intrinsic size. Production image policy remains `'self'` and `data:`, so Shopify CDN files are not used. Add to basket confirms the retail line. It does not open checkout. The prominent price is the Shopify unit amount multiplied by the selected quantity in pence. The per-pack amount is shown only when more than one pack is selected. “Including VAT” depends on the environment flag and one cached Admin confirmation, not a storefront field. Combined hair weight uses the same whole-gram pack weight. A direct link selects a variant by shade and length. The clean product URL stays canonical.

The narrow-screen bar repeats the shade, length, pack count, quantity price, and action once the main button has scrolled above the viewport. It hides when that button is visible, when the footer enters the viewport, and while the photograph lightbox, mobile navigation, or basket drawer is open. An unavailable variant keeps the bar disabled and labelled “Out of stock”.

Recorded, and not part of this implementation: a “Notify me when available” action, a more compact mobile gallery, and an enlargement control drawn on the main photograph.

Accordions render only Shopify content that was returned. Empty guidance metafields stay empty. The page does not invent specifications, quality claims, reviews, or delivery terms. Missing product copy is recorded in `docs/LAUNCH-CHECKLIST.md`. SEO title, description, and product structured data use the Shopify product and the selected retail unit price. The global `noindex` remains until publication is approved.

### Phase 3C — Basket and checkout integration

Complete. Final visual approval was given on 1 December 2026 after review of the updated screenshots. Functional acceptance on the same day passed, so the phase is complete. The basket page, basket drawer, and responsive header are frozen. `docs/design/review/phase-3c-refinement/` and `docs/design/review/phase-3c-acceptance/` are the visual baseline. The first frames remain in `docs/design/review/phase-3c/` and are not the baseline. Do not change this layout, photography, colour, or typography without a new approval.

The page keeps the 65/35 columns from 64rem. Desktop thumbnails are 96 by 128 pixels, line totals sit at the right of the product column, and the order summary uses the stone token, a serif heading, a prominent subtotal, a full-width Checkout button, and a centred Continue shopping link. Below 64rem the summary is the full content width and Checkout is at least 48 pixels high. Combined weight reads “g per pack · g total”. The empty state is centred and uses the existing outlined basket icon. The empty drawer adds the serif heading “Your basket is empty” beneath that icon. The drawer subtotal is 22 pixels and medium weight. On a short 320 pixel phone the footer actions use less space, the product list still scrolls, and every remove control can be reached. The increase control stops when a Shopify stock limit is known. The drawer keeps its approved desktop layout. On a narrow phone its rows and checkout are tighter, and a stock adjustment uses a stone notice. The header numeral sits beside the icon.

Acceptance checks on 1 December 2026 passed: lint, type checking, 133 unit tests, 8 Playwright tests, and the production build. Playwright confirmed the empty drawer heading, quantity and weight updates, refresh persistence, keyboard focus, a blocked checkout while a change is saving, both removal controls on a 320 by 520 screen, the stock-limit increase control, and an HTTPS Shopify handover.

The development-store password is a launch limitation, not an open design item. It is recorded in `docs/LAUNCH-CHECKLIST.md`. A checkout handover from this environment reaches the Shopify password page over HTTPS and does not open the hosted checkout form. The unlocked checkout recorded on 29 November remains the confirmation of the product, shade, length, quantity, and GBP amount. No payment is taken here. Password protection stays in place.

The basket identifier stays in the httpOnly `ikona_basket` cookie. The browser receives a short line key, Shopify’s GBP amounts, and the pack count. It does not receive the cart identifier or a checkout URL until Checkout is chosen. `/api/basket` and `/basket` are private and `no-store`. The existing CloudFront behaviours already disable caching for `/api`, `/api/*`, `/basket`, and `/basket/*`. That template was not deployed. The header basket icon opens the drawer and shows the pack count. `/basket` is the basket page. Checkout re-reads the cart and redirects only to an HTTPS Shopify checkout URL. No payment is taken here.

Checkout is the HTTPS Shopify URL from the existing retail cart flow. The development live-write guard remains the gate for validation commands that mutate a cart. The storefront basket used by a shopper on the development store is separate from that command: it still refuses every domain other than `ikona-development.myshopify.com`, and it is not enabled for production. No replacement checkout is built.

Professional basket behaviour stays on the existing private account routes. Phase 3C does not require a new professional-pricing validation.

### Phase 3D — Commerce technical acceptance

Complete on 1 December 2026. This was an acceptance pass over the retail journey that Phases 3A, 3B, and 3C already built. It did not add a page, a feature, or a visual change. Commit `9989856` and the screenshots in `docs/design/review/phase-3c-refinement/` and `docs/design/review/phase-3c-acceptance/` remain the frozen basket baseline. No new frames were added, because the joined journey uses those approved pages. The homepage still matches `docs/design/review/phase-2c/`.

#### Dependencies

- Phases 3A, 3B, and 3C are complete and their visual baselines stay frozen.
- Shopify remains the development store `ikona-development.myshopify.com`. Production Shopify, AWS, and DNS stay unchanged.
- The development-store password stays on. A hosted checkout form that stops at the password page is recorded, not bypassed.
- No payment, inventory edit, price change, or new catalogue copy.
- Node.js 24, Nitro 2, and the `aws-lambda` preset stay as they are.

#### Deliverables

- A written acceptance record in this plan, with the date and the test results.
- Journey screenshots only where the joined path is not already in an approved baseline. New frames go in `docs/design/review/phase-3d/` and do not replace `phase-2c`, `phase-3a-final`, `phase-3b-final`, `phase-3c-refinement`, or `phase-3c-acceptance`.
- Automated checks only for a gap this pass finds. They must not change the approved interface.

#### Acceptance criteria

- A shopper can move from `/shop` to a collection, a product, a basket line, `/basket`, and an HTTPS Shopify checkout URL.
- Quantities, weights, prices, and subtotals match the development store. A refresh keeps the basket.
- A missing Shopify record is a 404. An API failure is an error state, not an empty catalogue.
- Keyboard order, focus, contrast, and 44 pixel targets hold on the published shop, product, and basket surfaces. There is no horizontal overflow at 320, 390, 768, and 1440.
- Titles, descriptions, and canonicals are set. The global `noindex` remains.
- Public catalogue HTML stays retail and does not contain the basket. `/basket` and `/api/basket` stay `private, no-store`.
- The homepage still matches `docs/design/review/phase-2c/`.
- Lint, type checking, unit tests, Playwright, and the production build pass.
- Browser back and forward keep the shopper on the retail journey, and the basket still agrees after either move.
- The header pack count, the basket drawer, and `/basket` show the same lines and quantities.
- A temporary Shopify failure does not present a saved basket as empty.
- Checkout uses the latest basket read and does not start a second navigation.
- Basket identifiers, checkout URLs, and credentials stay out of logs and public HTML.
- Loading, quantity changes, and stock warnings are announced.
- Homepage, collection, and product timings on the local development server are recorded as indicative, not as production evidence.

#### Defects corrected

- A failed basket read was returned as an empty basket, so the page could say “Your basket is empty” while the saved basket remained. A saved basket that cannot be read now returns 503. The page keeps any lines it already shows and does not offer the empty state. The next successful read restores the lines. Covered by `tests/unit/retail-basket-service.spec.ts` and the temporary-failure Playwright test.
- Checkout cleared its busy state before the browser left the page, so a second activation could start another navigation. The first confirmed checkout now stays in progress. The Playwright checkout test sends one request when Checkout is activated twice.
- A quantity change and the in-progress state were not announced. Stock warnings already were. The polite live region now announces loading, updating, the new quantity, a stock warning, and checkout.

#### Acceptance result

Playwright walked from `/shop` to the all-extensions collection, the Genius Weft product, a basket line, `/basket`, and an HTTPS Shopify handover. Back and forward kept the collection, the product, and the two-pack basket in agreement with the header. A refresh after a failed read still showed the £375.00 line. A missing product and a missing collection are 404. The collection and product templates already say a catalogue failure is a temporary problem, not an empty catalogue. A live Shopify outage was not induced. Public product HTML and the basket response did not contain a cart identifier, a checkout token, or a Shopify token. The basket response is `private, no-store`. There was no horizontal overflow at 320, 390, 768, or 1440. The development-store password remains in place. The unlocked checkout on 29 November 2026 remains the hosted-line evidence. No payment was taken.

Local development timings, warm server, 1440 pixels, 1 December 2026: homepage DOMContentLoaded 159 ms and load 172 ms; the all-extensions collection 314 ms for both; the Genius Weft product 129 ms for both. These are not production measurements.

Lint, type checking, 135 unit tests, 12 Playwright tests, and the production build passed.

Commit `553edd8` closes the retail commerce milestone. The limitations below stay on the launch checklist. They do not reopen Phase 3D.

- The development-store password still stops a hosted-checkout inspection at the Shopify password page. The unlocked checkout on 29 November 2026 remains the hosted-line evidence. No payment was taken.
- `npm run validate:shopify` still leaves its `basket` check as `not-run` unless the development live-write guard is set.
- The CloudFront template has not been deployed.
- The local timings above are not production performance evidence.
- A live Shopify catalogue outage was not induced. The collection and product templates already describe that failure as a temporary problem, not an empty catalogue.

#### Outside this phase

Account, journal, search, shade matching, professional pricing, checkout branding, promo codes, “Notify me when available”, a more compact mobile gallery, and an enlargement control on the main photograph stay out of scope.

### Constraints for every milestone

- Frozen homepage visual design.
- IKONA development store only.
- Shopify remains the commerce source.
- No hard-coded catalogue prices and no locally calculated professional prices.
- No production deployment, AWS change, or production Shopify change.
- Provisional imagery and shade names stay documented.
- Final commercial photography is not a precondition.

## Phase 4

Approved in principle on 1 December 2026 and divided into the milestones below. Each one is reviewed on its own. Phase 4A is closed. Phase 4B is complete and frozen. Phase 4C is closed. Phase 4D is complete and frozen. Phase 4E.1 findings are approved. Phase 4E.2 refinements are implemented on the read-only desk. The development app version was released on 2 December 2026. The review metaobject and one pending index record exist on the development store. New applications upsert that index. Product pricing, basket identity, and checkout preparation withhold professional pricing for a pending, declined, or suspended application. Phase 4E.2 is formally accepted. The customer-details extension remains deferred and is not a launch requirement. Version `ikona-professionals-11` loaded its static bundle and did not project a body. Rendering and pinning remain unresolved. The source is preserved at `deferred/ikona-professionals-customer`. Version `ikona-professionals-13` removes that extension from the released development app. The embedded desk remains operational. Phase 4E.3 is implemented on the development store. Do not change Shopify scopes without a separate approval. Phase 4E.4 is accepted and committed as `95da68e`. Phase 4E.5 is visually accepted. Phase 4 development is closed. Phase 5A is accepted. Phase 5B is accepted as the local CMS foundation. Nuxt Studio is not fully operational. Phase 5C is visually approved and complete. Phase 5D drafts remain private. Phase 5F visually approves Hair Quality, the Length Guide, Extension Methods, Our Story, Professional Access, and `/professionals` at 320, 390, 768, and 1440px. `docs/design/review/phase-5f/` is that baseline. Content and publication are not approved. Phase 5G has not started. UAT deployment waits until Phase 5 is accepted. Phase 4E.6 and Phase 4F stay closed.

Shopify Customer Accounts provide the customer identity for both retail and professional customers. There is one Shopify catalogue and one inventory. Shopify remains authoritative for every price and discount. A professional application does not grant trade eligibility; an explicit approval does. Public catalogue pages stay retail. Customer information, professional eligibility, and personalised prices stay out of shared caches. The approved retail baselines stay in place. New account screens reuse the existing design system and shared components.

The development store stays `ikona-development.myshopify.com`. Password protection stays on. Production Shopify, AWS, DNS, catalogue data, inventory, and pricing stay unchanged. No order or payment is submitted.

### Phase 4A — Customer authentication and session integration

Closed on 1 December 2026. The header screenshots in `docs/design/review/phase-4a/` are visually approved. The live development-store browser acceptance, including the identity-removal check, is recorded below and in `docs/design/review/phase-4a-acceptance/`. Those files do not replace the retail baselines. Phase 4B is complete.

This milestone connects the existing Customer Account session to the retail storefront and the retail basket. It does not add a second sign-in flow. The OAuth flow in `server/services/shopify/customer-account.ts` and `shared/shopify/oauth.ts` still covers discovery, PKCE, state, the issuer check, the ID token, encrypted HttpOnly cookies, access-token refresh, and logout. The browser session on 29 November 2026 remains the authentication evidence. `npm run validate:shopify` still does not perform that browser session, so its `customer-login` check remains `not-run`.

The header account control now links to that login route and, once a session is open, to logout. Return paths are checked on the server. A product return keeps `shade` and `length` when those values are safe slugs. Protocol-relative, encoded external, and malformed paths return to `/`. A signed-in retail basket sends the server’s customer access token with country GB and no company location. Shopify must show that customer, country GB, and no company location before checkout. Signing out, a failed refresh, or a retired session removes that token. If Shopify does not confirm the change, checkout stays closed and the lines remain. Prices, availability, and totals stay the amounts Shopify returns. A browser body cannot set a token, customer, or company location. Overlapping basket changes and token refreshes share one in-flight refresh and one basket queue.

The development Storefront token cannot read the cart customer without `unauthenticated_read_customers`. That scope is not added. Shopify confirms a retail identity when it accepts the buyer-identity change and returns country GB with no purchasing company. That confirmation, with the hosted checkout account, is the signed-in association evidence. It still cannot read the customer id back from the cart. At the close of Phase 4A the account page was unpublished, and a document request for `/account` started sign-in and returned to `/`. Phase 4B publishes the account pages and returns a guest to sign-in with that account path. `/account/dev` stays behind its flag.

#### Live browser acceptance, 1 December 2026

This pass used the development store through the ngrok tunnel and a real Shopify customer session for `hello@ikonahair.com`, customer ending 5770. No payment or order was submitted. The unit tests and Playwright tests mock Shopify. They do not replace these results. `npm run validate:shopify` still does not perform the browser session, so `customer-login` remains `not-run`.

A guest added IKONA Genius Weft, Espresso, 20 inch, quantity 1, at £375.00. The first callback returned to `/`. The stored return path was discarded unless it was exactly `/account/dev`. `readLoginTransaction` now restores that path through `safeReturnPath`. A later sign-in from the product page returned to `/products/genius-weft?shade=shade-001&length=20`, with Espresso and 20 inch still selected, the same basket line, and checkout ready. A sign-in from `/basket` returned to `/basket` with the same line.

The first logout also cleared `ikona_basket`, because that cookie was in the authentication-cookie list. Logout now clears the session cookies and leaves the basket cookie. After that correction, signing out removed the customer session and left one Espresso 20 inch pack at £375.00, with retail checkout still ready.

Hosted checkout was opened from the signed-in basket in an already authorised browser. The password page did not appear. The contact showed `hello@ikonahair.com` and did not ask for another sign-in. The summary showed IKONA Genius Weft, Espresso / 20 inch, quantity 1, a £375.00 subtotal, and a GBP total of £375.00 before shipping. Pay now was disabled because the development store cannot accept payments.

`GET /account/refresh` rotated the access token and did not rotate the refresh token. The basket was unchanged. A separate check moved the stored access-token expiry into the past, then read `/api/basket`. That read refreshed the session: the remaining lifetime moved from 3,439 seconds to 3,598 seconds. The same line, quantity, and £375.00 price remained, and checkout stayed ready. The temporary route used to set that expiry was removed and is not part of the application.

The same browser session was used for the closing identity check. Cookies were not cleared and a new browser was not opened. While signed in as `hello@ikonahair.com`, hosted checkout showed that email as the account, with an account menu and no email field. Name and address fields were empty. After storefront sign-out, the basket was still one Espresso 20 inch pack at £375.00 and checkout was ready. Hosted checkout then showed a guest contact: an empty email field, a Sign in link, and no account menu. The page text did not contain `hello@ikonahair.com`. The order summary still showed IKONA Genius Weft, Espresso / 20 inch, quantity 1, and a GBP total of £375.00. Pay now stayed disabled. No payment was submitted.

The signed-in account chip is the authenticated identity. The empty email field after sign-out is the guest contact, and its browser autocomplete did not fill an address. United Kingdom remains the retail basket country, not a retained customer. The Storefront API still cannot show a null customer id. The hosted checkout in the same browser is the evidence that the previous identity was not retained.

Lint, type checking, 139 unit tests, 12 Playwright tests, and the production build passed after the earlier corrections. Those automated checks use mocked Shopify responses. The browser results above are the live evidence. No further code change was required for the identity-removal check.

#### Dependencies

- Phase 3D is complete. Commit `553edd8` and the approved retail baselines stay frozen.
- The development-store Customer Account client, callback URL, and session key stay as configured for the ngrok tunnel.
- The 29 November authentication evidence and the existing unit tests are the starting point.

#### Deliverables

- The header account control starts the existing `GET /account/login` flow. After a successful callback the shopper returns to a safe storefront path. Sign-out uses the existing `GET /account/logout` flow. No account dashboard is published.
- `safeReturnPath` accepts only same-site storefront paths that already exist: `/`, `/shop`, a published collection, a published product, and `/basket`. Every other value, including an absolute URL, returns `/`. `/account/dev` remains available only while the development account flag is on.
- Account routes that require a session, other than login, callback, and logout, send an anonymous shopper to login with that safe return path. `/account/dev` stays behind its existing flag and is not the customer experience.
- Before a signed-in basket read, change, or checkout, an expired access token is refreshed through the existing session refresh. If the refresh fails, the shopper is asked to sign in again and the basket lines are kept.
- A signed-in retail basket sends Shopify `customerAccessToken` with country GB and no company location. A guest basket stays anonymous. Signing out removes the customer token from the cart and keeps the lines at retail prices. A browser-supplied customer token or company location is ignored.
- Checkout re-reads that cart and redirects only to an HTTPS Shopify URL. No payment is taken.

#### Exclusions

- Orders, addresses, and the account dashboard. Those are Phase 4B.
- Shopify checkout branding. That is Phase 4C.
- The professional application. That is Phase 4D.
- Company location, trade prices, and professional checkout. Those are Phase 4E.
- A new OAuth implementation, a server-side session store, or a change to the encrypted cookie design.
- An empty `/account` page. The header does not gain a new layout, colour, or type style.
- Production Shopify, AWS, DNS, catalogue data, inventory, pricing, and the storefront password.

#### Acceptance criteria

- The existing customer-account unit tests still pass, including PKCE, the ID token, refresh, logout, and the rejection of an external return URL.
- Sign-in from a product or `/basket` returns to that page. An absolute return URL returns to `/`.
- A reload keeps the session. An expired access token is refreshed. A failed refresh asks for sign-in and does not clear the basket lines.
- Logout clears the authentication cookies, redirects through Shopify’s end-session endpoint, and leaves the basket lines in place without the customer token.
- A guest basket has no customer token. A signed-in retail basket has the customer token, country GB, no company location, and the same retail Shopify prices.
- Checkout for that basket is one HTTPS Shopify handover. The development-store password may still stop the hosted form. That limitation is recorded, not removed.
- Guest catalogue HTML stays retail and does not contain the customer, the access token, or a checkout URL. A response carrying a session cookie stays `private, no-store`.
- Lint, type checking, unit tests, Playwright, and the production build pass.

### Phase 4B — Customer account experience, orders and addresses

Closed on 1 December 2026. The screenshots in `docs/design/review/phase-4b/` are the frozen visual baseline. They do not replace the retail baselines. Do not change that account layout, colour, or typography without a new approval.

Phase 4A is closed and is the dependency. The signed-in header icon now opens `/account` and is named “My account”. The anonymous icon starts sign-in and is named “Sign in”. The account area uses the existing Customer Account API and the existing encrypted session. Shopify remains the source for the profile, orders, and addresses. Nothing from those responses is copied into DynamoDB or another store. The development store stays the only target. Password protection stays on. No production Shopify change, AWS deployment, DNS change, catalogue change, inventory change, or payment is included.

#### Routes

- `/account` is the dashboard. It replaces the current document redirect to sign-in once the page has real content. Until then that redirect stays, so an empty account route is not published.
- `/account/orders` lists the signed-in customer’s orders.
- `/account/orders/[id]` shows one order.
- `/account/addresses` lists, adds, edits, and removes that customer’s addresses.
- Personal details sit on `/account`. A separate profile route is not added.
- Sign-out is a text button in the account area and uses the existing `GET /account/logout`. It is not the header icon.
- `/account/dev` stays behind its flag and is not the customer experience.

A guest who opens any of these HTML routes is sent to the existing login with that page as the safe return path. Login, callback, and logout stay as they are.

#### Customer Account API

Reads and changes go through the authenticated server session. The existing `CUSTOMER_PROFILE` query already asks for the customer id, first name, last name, email, address ids, and order id and name. Phase 4B extends the Customer Account queries only far enough to render an address and an order: the address fields Shopify returns, and the order date, status, totals, and lines Shopify returns. It does not add `unauthenticated_read_customers` or any other API permission.

On 29 November 2026 the retail test customer had no first name, no last name, no addresses, and no orders. The live account therefore starts from those empty results. The implementation does not invent a name, an order, or an address for screenshots or fixtures that are presented as live.

Personal details are limited to what the Customer Account API accepts for this client. First name and last name are editable when `customerUpdate` accepts them. Email is shown and stays read-only unless a verified Customer Account change is confirmed before that form is built. A telephone number is shown when Shopify returns one, and it is edited only when the same update accepts it. Otherwise it stays read-only.

Address create, update, and delete use the Customer Account mutations for the signed-in customer. The server loads that customer’s addresses and accepts a change only when the address id is in that list. An order page loads the order through the same customer and returns 404 when the order is not one of theirs. The browser cannot submit another customer’s id, an access token, or a company location.

#### Header

The icon, size, colour, and position stay as approved. Only the destination and the accessible name change.

- A signed-in header icon opens `/account` and is named “My account”.
- An anonymous header icon starts the existing sign-in and is named “Sign in”.
- The mobile menu uses the same words: “Sign in” or “My account”. It does not contain Sign out.
- Sign out remains inside the account area.
- Professional eligibility is not shown in the header.

#### Design

The page uses the default layout, so the approved header and footer stay in place apart from the account control above. The account area is ivory, centred, and limited to about 1200 pixels. Headings use the existing serif. Text and navigation use Montserrat. The current section is burgundy. Panels use ivory, a soft-stone border, and one heading. Editing forms stay within about 760 pixels. Shared components do not gain new colours. No hex value is added to a shared component. Customer-facing copy does not name Shopify, an API, or an implementation limit.

From 64rem, Overview, Orders, and Addresses sit in a narrow column beside the section. The current section uses `aria-current="page"` and a burgundy indicator. Sign out sits beneath that navigation, separated by a rule. Below 64rem the three sections stay above the account content and Sign out moves below it. The row wraps instead of scrolling sideways. Each control is at least 44 pixels high. Keyboard order follows the visual order. The approved global header and mobile menu stay unchanged.

`/account` is headed “My account”. When a first name is present it says “Welcome back, [first name].” Otherwise it says “Welcome back.” The email stays in Personal details. A missing name, email, or telephone reads “Not provided”. Email and telephone are read-only. There is no customer-care instruction, because that process is not published. Personal details use two columns from 48rem and one column below that. “Edit details” sits on the right of the heading. Long names and email addresses wrap. Professional access stays in the existing panel. Its sentence and link follow the application status. It does not show a trade price or `IkonaEligibility`.

An empty order list says “You have no orders yet”, then “Your orders will appear here once you've placed an order.”, with Explore the collection and the existing outlined basket icon. It does not also say “0 orders”. `/account/orders` uses the same empty state and the same order row as the dashboard summary. A further page is requested only when one exists. There is no reorder action.

`/account/orders/[id]` shows the lines, quantities, totals, delivery address, and fulfilment for that order. A missing or foreign order is a 404, not an empty order. There is no live order-detail screenshot until a real order exists.

`/account/addresses` shows compact address cards, two columns from 48rem and one column below that. The default address is labelled. Add, edit, and remove remain. Delete asks for confirmation. The current default address explains that another address must be saved and set as the default before it can be removed. A new address prefills the customer’s first and last name when those are present. Editing keeps the saved values. A UK telephone number can be entered in a domestic or international form, is normalised before it is sent, and stays in the form with a field error if it is rejected. The labels use British English, including postcode. An empty list says that no address has been saved.

Loading uses `IkonaSkeleton` with `aria-busy` and a text alternative. A failed Customer Account read uses `IkonaNotice` and a way to try again. It does not substitute sample data. An expired access token uses the existing refresh. If the refresh fails, the shopper is sent to sign in and returned to the account page they requested. The basket is left unchanged.

#### Security

- Account data is read and changed only on the server, with the encrypted session cookies.
- Account HTML and account responses stay `private, no-store`, with `noindex`.
- The HTML does not contain an access token, a refresh token, a cart id, or a checkout URL.
- The customer id is not printed. An order id or address id may appear in its own URL or form because the server checks that it belongs to the session before using it.
- Address and profile changes are POST requests and pass the existing origin-secret check, together with the SameSite Lax session cookie.
- A browser-supplied customer id, access token, or company location is ignored.

#### Visual acceptance

Screenshots are taken at 320, 390, 768, and 1440 pixels and saved under `docs/design/review/phase-4b/`. The set covers the dashboard, order history, address management, both empty states, the signed-in header, the anonymous header, and the mobile menu. An order-detail screenshot is taken only from a real Shopify order. The retail test customer has none, and this proposal does not create one. Until a real order exists, the detail screen is covered by a mocked Customer Account test and the missing live screenshot is recorded. A mocked response is not saved as visual evidence.

The visual set was approved on 1 December 2026, subject to the closure refinements below. The screenshots do not replace the retail baselines.

#### Live development-store result, 1 December 2026

The retail customer `hello@ikonahair.com` was used. No order was created, no payment was submitted, and `unauthenticated_read_customers` was not added.

- Personal details saved Test and Customer through the form, survived a reload, and were then cleared. The heading returned to the email. Email stayed read-only. Shopify returned no telephone number. `customerUpdate` accepts only first and last name, so the telephone stays read-only.
- An address was created, edited from 1 Test Lane to 2 Test Lane, set as the default, and the non-default address was deleted. Each change survived a reload.
- Selecting the default option while creating an address did not mark it as the default. A following `customerAddressUpdate` with `defaultAddress: true` did, and create now does that when Shopify leaves the new address unset.
- Shopify rejected the telephone `07700 900123`. The address was saved without a telephone.
- Shopify refused to delete the remaining default address until another default exists. After the other address was removed, one default address remained. The Customer Account API cannot delete that last address, and `write_customers` was not added. The remaining address is 3 Test Lane, London, SW1A 2AA, United Kingdom, with no telephone. The customer name on that address is still Test Customer.
- Orders stayed empty. There is no live order-detail screenshot. The populated order screen is covered by a fixture test only.
- Sign-out returned to the homepage. The header became Sign in, and the basket stayed one Espresso 20 inch pack at £375.00. Signing in again restored the empty name, the empty order list, and the remaining address. The basket was unchanged.

#### Refinement, 1 December 2026

The account area was refined after the functional acceptance above. That refinement was approved subject to the closure changes below. The approved desktop header, mobile header, and signed-in and anonymous menus were not redesigned.

The dashboard heading is now “My account”, with “Welcome back.” when no first name is stored. Empty personal details say “Not provided”. The empty order state no longer mentions a zero count. Address cards use a responsive grid. A rejected telephone number is kept on the form, and a created address is removed again if the telephone is rejected. The last default address explains why it cannot be removed.

`/account/review` renders clearly labelled test fixtures for a populated order list, several address cards, a long name and email, and the removal dialog. It is available only while the development account flag is on, and it is not the customer experience. Those screenshots are fixtures. They are not live orders.

Outstanding limitations:

- Live populated order history and order-detail validation remain outstanding. No order was created.
- Customer email and telephone stay read-only. No published customer-care process updates them.
- The last default address still cannot be deleted. The development store still has 3 Test Lane, London, SW1A 2AA, United Kingdom, with no telephone. The address name is still Test Customer.
- The earlier telephone `07700 900123` was rejected and was not stored. A valid UK number is normalised and sent. An invalid number is no longer dropped from a saved address.
- Development-store password protection, the missing Storefront cart-customer read, and the unpublished customer-care route remain as previously recorded.

#### Closure, 1 December 2026

The visual review of commit `7241e6e` approved the account on desktop, tablet and mobile, subject to the refinements in this section. Those refinements are part of the frozen baseline.

- An order reference reads `Order #1001`. A GBP amount reads `£375.00` without a currency suffix. Another currency keeps its code after the amount.
- A paid order that Shopify has not fulfilled, and that has no shipment evidence, reads “Preparing your order”. “Dispatched” and “Delivered” appear only when the order or a shipment supports them. Payment, cancellation, refund, and partial fulfilment stay as Shopify reports them. Each populated row includes “View order”. The row is one keyboard-accessible link at every supported width.
- Removing an address that is not the default offers Cancel beside Remove address where the row has room. The default address keeps its explanation and Close. Focus, Escape, and the existing mutation checks stay in place.
- From 64rem, Sign out sits beneath the account navigation, with a divider and 40 pixels of separation. It does not follow the height of the main content. Below 64rem it stays under the account content.
- A full-page screenshot can repeat the sticky header. The rendered page has one header. Account headings keep a 120 pixel scroll margin, which clears the measured 108 pixel header. Entering and leaving personal-details edit mode was not repeated in the Phase 4B session because that development session had ended. It was repeated on 1 December 2026 during Phase 4C. The heading stayed 124 pixels below the 108 pixel header at 390, 785, and 1440 pixels. The account design was not changed.
- `/account/review` returns 404 in production, including when the development account flag is set. Fixture screenshots are not live Shopify orders or addresses.

These launch checks remain outstanding. Fixture and mocked tests do not satisfy them:

- Live populated order history and a live order detail.
- Order ownership and cross-customer isolation against real order data.
- An end-to-end test purchase.
- A customer-care route for changes to the read-only email and telephone.
- Cleanup of the development test address at 3 Test Lane, London, SW1A 2AA. The address name is still Test Customer.
- The existing development-store and infrastructure limitations, including password protection, the missing Storefront cart-customer read, and the store’s inability to accept a payment.

No order was created and no payment was submitted for this closure. Phase 4C had not started when Phase 4B closed.

#### Exclusions

Checkout branding stays in Phase 4C. Professional applications stay in Phase 4D. Eligibility and trade prices stay in Phase 4E. The account and professional journey acceptance stays in Phase 4F. Journal, search, and shade matching stay unpublished. No second authentication flow, no DynamoDB customer record, and no local copy of an order or address.

#### Acceptance

- A signed-in customer sees only the profile, orders, and addresses Shopify returned for that session.
- The retail test customer’s empty orders and empty addresses are shown as empty.
- Another customer’s order id or address id returns 404 or is rejected, and does not render their data.
- Sign-out from the account area ends the session and returns to the shop. The basket lines remain.
- A guest is sent to sign in and then back to the requested account page.
- An expired session refreshes or returns to sign-in without clearing the basket.
- Public catalogue HTML stays retail. Account responses stay `private, no-store` and contain no access token.
- The header keeps its approved layout. The icon and mobile menu use My account or Sign in as specified.
- Lint, type checking, unit tests, Playwright, and the production build pass.
- The visual set is approved and the milestone is closed.

### Phase 4C — Shopify checkout branding and visual acceptance

Accepted and closed for the IKONA Development store on 1 December 2026. The hosted checkout branding, hosted sign-in, responsive layouts, and anonymous cart created at sign-out are approved. No further visual change is required. The applied settings are in `docs/design/SHOPIFY-CHECKOUT-BRANDING.md`. These security launch gates remain open and have not passed: Customer A to Customer B isolation with two independently authenticated accounts; a previously opened checkout URL retaining billing or delivery information; professional pricing and eligibility isolation after sign-out and account switching; and live order ownership and access-control validation. Shopify’s Storefront API cannot revoke a checkout URL. A cart expires 30 days after its last update, and an update restarts that period. The storefront replaces the cart cookie and does not claim the old URL is closed. This development-store result does not prove the production Grow plan.

Align the Shopify-hosted checkout with the approved IKONA identity. Shopify keeps the checkout, payment processing, and commerce security. Use Shopify’s supported branding configuration only. Use the existing design system: the official IKONA Hair logo, burgundy `#400D18`, champagne `#E3C99B`, ivory `#FAF7F2`, stone `#EBE1D5`, border `#D9CFC3`, primary text `#241D1C`, muted text `#726762`, and the storefront typography or the closest type Shopify supports.

Before proposing the final configuration, review every branding control available on the Shopify Grow subscription, including the hosted customer sign-in screen where Shopify exposes branding for it. Where a token cannot be matched, record the limitation and the closest supported alternative. Do not replace the hosted checkout, add unsupported CSS overrides, add a Shopify Plus dependency, or add another payment integration.

#### Scope

The official IKONA logo and checkout header. Page and order-summary backgrounds in burgundy, champagne, and ivory. Buttons, links, form controls, focus, validation messages, and the order summary, kept consistent with the storefront where Shopify allows it. Typography aligned with the storefront, within Shopify’s supported type. Product imagery. Guest checkout and signed-in retail checkout. The hosted customer sign-in screen, where branding is supported. Order confirmation and order status, where Shopify supports branding there. Whether a branded checkout domain is feasible. Approved professional checkout is reviewed after Phase 4E, using the same widths and the same visual approval. It does not start with the retail review.

#### Visual acceptance

Capture the real Shopify-hosted checkout on desktop and mobile, at 320, 390, 768 and 1440 pixels. Review a guest checkout and an authenticated retail checkout: contact and delivery, the order summary expanded and collapsed, the payment section without submitting payment, retail pricing, validation and error states where they can be reproduced safely, typography, spacing, contrast, and the transition from the IKONA basket. Place each screenshot beside the approved storefront and basket at the same width. Those comparisons use the frozen baselines and do not replace them. Save the evidence under `docs/design/review/phase-4c/`. Present those screenshots for explicit visual approval before the milestone is closed. Completing the Shopify settings does not close the milestone.

#### Restrictions

Development store only. Password protection stays on, with an authorised browser session for the inspection. No production Shopify change, AWS deployment, DNS change, inventory change, pricing change, or payment. If the order confirmation cannot be inspected without a test order, record that and ask for a separate approval.

Depends on Phase 4A for a signed-in retail checkout and on the visual approval of Phase 4B before this milestone starts. Professional checkout screens depend on Phase 4E. The production Grow compatibility check required before Phase 4E also applies to any professional checkout branding.

### Phase 4D — Professional applications

Completed on 2 December 2026. The accepted visual design is commit `b00e22d`. The live acceptance record is commit `a592b77`. It does not grant eligibility or change a price. The customer identity still comes from Phase 4A. Approval and pricing stay in Phase 4E. Completion is not production approval.

`/professionals` explains the relationship, including the 10% saving that is available only after verification and approval. It does not calculate that saving. `/professionals/apply` requires the existing customer session. A guest returns through the existing sign-in. The form collects the name, the read-only account email, the business or salon name, the professional type, the business postcode, the extension methods, an optional Instagram profile or website, and the required declaration. It does not collect an evidence file.

The application is the customer metafield `$app:ikona.professional_application`, type `json`, schema version 1. Admin access is `MERCHANT_READ`, Storefront access is `NONE`, and Customer Account access is `READ`. Shopify rejected that access on an ordinary namespace, so the definition uses the app-owned namespace. The schema is recorded in `docs/PROFESSIONAL-APPLICATION.md`. A new submission is `pending` and is written with compare-and-set, so a concurrent request cannot replace an existing application or a review decision. An unreadable value is left unchanged.

The homepage layout is unchanged. Its Professional access action now links to `/professionals`. The account page changes only the existing professional-access sentence. The footer professional links open the same page. No company, contact, location, or role is created. `professionalEligibility` is unchanged.

Fixture screenshots live in `docs/design/review/phase-4d/`. They are not live Shopify results. The definition exists on the IKONA Development store. The read-only check is `npm run shopify:application:plan`.

The visual design in commit `b00e22d` is accepted and frozen. Visual and live functional acceptance was approved on 2 December 2026. The regenerated fixture screenshots match those accepted pages. They remain fixtures, use `example.com`, and are labelled as such. Phase 4E.2 refinements are implemented on the read-only desk. Live Admin acceptance is outstanding.

On 2 December 2026 the journey was run in a browser against `https://splashing-enforced-jittery.ngrok-free.dev` and `ikona-development.myshopify.com`, using Shopify’s Customer Account sign-in. Before submission, neither `hello@ikonahair.com` (customer ending 5770) nor `professional@ikonahair.com` (customer ending 1498) had an application. The retail customer had no company contact. The professional customer remained a contact of IKONA Test Salon with one location, IKONA Test Salon UK (`gid://shopify/CompanyLocation/45099090250`). A Storefront read of SKU `IK-GW-20-001` returned Espresso, 20 inch, available, £375.00.

The retail basket already contained one IKONA Genius Weft, Espresso, 20 inch, at £375.00 when the customer arrived, so a second pack was not added. The signed-in total was £375.00. The read-only email was `hello@ikonahair.com`. One application was submitted for Alexandra Montague, IKONA Acceptance Test Salon, Salon owner, SW1A 1AA, with Wefts, Nano rings and Tape-ins. Instagram and the website were empty. The Admin API then read schema version 1, status `pending`, owned by the retail customer, submitted at `2026-12-02T08:25:32.619Z`. No company, location or role was created, and the Shopify profile remained Test Customer. The retail price stayed £375.00.

Reloading showed **Application received**. My account showed **Your application is being reviewed.** Signing out left a new anonymous basket with the same pack at £375.00. Signing back in as the retail customer showed the same pending account sentence and the same basket. A second submission returned HTTP 409 and left the stored salon name, status and submission time unchanged. The confirmation and account views follow the stored status. They do not display the stored business fields, and the account names shown are the Shopify profile names.

The professional customer then signed in through the same browser after the retail sign-out. This was not a second simultaneous browser context. Their application read returned `not-applied` for `professional@ikonahair.com`, the form was empty, and the account said **Apply with your customer account.** No application was submitted for them. A further Admin read found the retail application unchanged and the professional customer still without an application or a second location. Their session was showing the anonymous basket at the retail £375.00 price. The broader Customer A to Customer B gate was not exercised and is not passed.

Screenshots of this session are in `docs/design/review/phase-4d-acceptance/`. They are separate from the fixture screenshots in `docs/design/review/phase-4d/`.

The four Phase 4C security launch gates remain open: Customer A to Customer B isolation, previously opened checkout URLs, professional pricing isolation, and live order ownership. No review timeframe is promised and no confirmation email is sent. The submission limit is five new applications in ten minutes for each customer on one server process. It is not shared across Lambda instances, and no distributed limiter was added.

### Phase 4E — Professional eligibility and trade pricing

Approved in principle on 2 December 2026. Phase 4E.1 findings are recorded below. Phase 4E.2 is formally accepted. The customer-details extension remains deferred. Phase 4E.3 is implemented on the development store. Phase 4D completion is not production approval. Shopify remains authoritative for every selling price. The server does not calculate 10 percent. Public catalogue HTML stays retail. Personalised prices and eligibility stay `private, no-store`. Checkout stays on Shopify and no payment is taken here.

The approved desk is an embedded Shopify Admin app named IKONA Professionals, on the existing development app. The customer-details block was part of that approval and is now deferred. There is no separate management website. Staff may deliberately reopen a declined application. A customer cannot resubmit at will. Customers may see a separate customer-friendly decision reason. Internal notes and the audit history stay private. An existing verified professional does not need a retrospective application. Approval and decline tests use new development customers. `hello@ikonahair.com` and `professional@ikonahair.com` stay unchanged. Notifications remain a separate milestone.

#### Phase 4E.1 findings, 2 December 2026

These findings are documented or read from the development store. They are not a live production verification. No Shopify resource was created or changed.

Shopify’s Help Center says B2B is available on Basic, Grow, Advanced, and Plus. Grow includes companies, company locations, Ordering-only permissions, and up to three active catalogue assignments across active B2B markets. Direct catalogues on a company or location are Plus only. The approved design uses the existing B2B market catalogue, not a direct company catalogue, so it is inside the documented Grow catalogue limit. Shopify’s headless B2B guide says a plan with B2B can pass `customerAccessToken` and `companyLocationId` on `cartCreate`, and that checking out that cart leads to a B2B checkout. The same Help Center table says contextual checkout through Shopify Markets is available on Advanced and Plus, not Grow. That Markets checkout row is a different documented feature from B2B catalogue pricing. It is not proof that a production Grow checkout will refuse a headless B2B cart, and it is not proof that it will accept one. Production was not queried. `professional-pricing` and `grow-compatibility` remain `not-run`.

A read-only query of `ikona-development.myshopify.com` returned plan name Grow App Development, with `partnerDevelopment` true and `shopifyPlus` false. The 29 November contextual prices were on that development store. They do not verify the production shop.

The installed app is IKONA Commerce Integration Dev. Its current scopes include `write_companies`, `write_customers`, `write_markets`, `write_metaobject_definitions`, and `write_metaobjects`. No additional Admin scope is required for the approved data model. The app title has not been changed to IKONA Professionals. This repository has no Shopify app configuration and no admin extension. Shopify documents the customer block target `admin.customer-details.block.render` and App Home ID tokens. Those targets are not deployed on this app, so their installation on this app is not yet live-confirmed. Deploying them is not part of Phase 4E.1.

Shopify documents staff authentication as an ID token, signed with the app secret, checked for `exp`, `nbf`, `aud` equal to the app client ID, and matching `iss` and `dest` hostnames. The token expires in about one minute. Its `sub` claim identifies the user. Exchanging it for an online access token adds the staff member’s associated user and makes Shopify enforce that person’s permissions. A customer-account session is a different token and cannot satisfy those checks. This authentication has not been exercised, because the embedded app is not deployed. Staff routes must read only the Admin bearer token. A valid `ikona_session` cookie grants no staff access.

No professional-review metaobject exists. The store has the merchant-owned `hair_shade` definition and two Shopify-reserved definitions. Shopify documents that an app-owned metaobject with admin access `MERCHANT_READ` and storefront access `NONE` is viewable by staff and is not available to the Storefront API. That visibility is not live-confirmed until the definition exists. The queue source is the customer application metafield, so the existing pending application appears even though it predates the review record. A missing review record is an explicit reconciliation state. A failed review-record write stays visible and blocks the next mutation. It does not drop the application.

The 2026-10 `CompanyAddressInput` fields are optional in the schema, including `address1`, `city`, `zip`, `countryCode`, and `zoneCode`. An empty shipping address leaves the location currency on the shop’s primary market. The test salon address is not a valid source for a new company. Approval must wait until staff have saved a verified `address1`, city, postcode, and country `GB` on the private review record. The operation refuses to create a location without those four values.

The public production CSP sets `frame-ancestors` to `'none'`, and `X-Frame-Options` is `DENY`. The customer block is rendered by Shopify Admin and does not need this storefront to be framed. The embedded app home does. Only that home document may allow `frame-ancestors` for `https://admin.shopify.com`, and only that document may omit `X-Frame-Options`. The public storefront headers stay unchanged. CloudFront is not deployed. Its planned public cache behaviour forwards neither cookies nor `Authorization`. The planned `/api/*` behaviour disables caching but its origin policy also omits `Authorization`. Before any AWS deployment, the staff home and staff API need private behaviours that forward `Authorization`, cache nothing, and do not change the public behaviour. UAT basic authentication would also challenge an Admin iframe. Staff responses are `private, no-store`.

#### Eligibility

Exactly one company location is not sufficient. For a customer with a stored application, professional pricing requires status `approved`, exactly one location, membership of the existing professional market, and a contextual amount returned by Shopify. Pending, declined, and suspended applications stay on retail prices even when a company role remains from an incomplete operation. A customer with no application remains eligible only when that one location is already on the professional market, which is the current `professional@ikonahair.com` arrangement. An approved application without that Shopify eligibility stays on retail prices and the account says access could not be confirmed. Product pricing, basket buyer identity, and checkout preparation use this same decision. Several locations fail closed.

#### Operation claim and recovery

The final status compare-and-set is not the lock. Before any company, location, market, or role mutation, the server writes an operation claim to the review metaobject with compare-and-set. The claim contains the action and a new operation id. A second Lambda instance loses that compare-and-set and stops. There is no in-memory lock and no DynamoDB table. Shopify is the durable lock.

The review record stores the company, location, contact, and role-assignment ids after each successful mutation. Company and location creation also send a deterministic `externalId` derived from the customer id. If Shopify accepts the mutation but the identifier is not saved, recovery queries that `externalId`, saves the returned id, and continues. It does not create another company. A later request for the same action resumes the stored step. A different action is refused while a claim is open. Staff can abandon a claim only after the `externalId` lookup shows that the Shopify resource was not created. Decline claims the record and writes `declined` without creating a company. Suspension and reinstatement use the same claim, then the existing revoke and new assignment behaviour.

The same customer-friendly decision reason is the only decision text copied to the customer metafield. Internal notes and the audit entries remain on the review metaobject.

#### State transitions

| From | To | Who | Eligibility |
| --- | --- | --- | --- |
| Absent | `pending` | Signed-in customer | Unchanged. Already built. |
| `pending` | `approved` | Staff, after the claim, address, market, and contextual price checks | One Ordering-only location on the professional market. |
| `pending` | `declined` | Staff | No company is created. |
| `declined` | `pending` | Staff, as a deliberate reopen | No customer resubmission. No company is created by the reopen. |
| `approved` | `suspended` | Staff | The Ordering role is revoked. The company and location remain. |
| `suspended` | `approved` | Staff | The same location receives a new Ordering assignment after a new contextual price check. |

A customer submission cannot set a status, reason, company id, or price. A repeated or conflicting staff write returns the stored record.

#### Stages

4E.1 is this finding. It does not authorise a Shopify mutation, a new customer, a production read, or an AWS change.

4E.2 is the read-only desk. Its refinements were implemented on 2 December 2026. It is formally accepted. Phase 4E.3 is implemented on the development store. The desk uses Shopify Polaris and does not use the storefront serif. The queue search is about 320 pixels wide, with the placeholder “Name, business or email”. Filters cover pending review, approved, declined, suspended, and all applications. The default is pending review. Shopify cannot sort the index by submission time, so each fetched page is ordered by that time after it arrives. That is not a global oldest-first order. Displayed status labels are capitalised and stored identifiers are unchanged. Rows are links. Refresh shows the last updated time, and each page holds 25 applications. A missing review index is not shown as zero. Loading, empty, and error states include a retry action where a retry can help.

The application page is ordered as applicant details, professional access and decision actions, internal notes, then activity and audit history. A status badge and a link back to the queue stay visible. Company, location, role, market, provisioning, and the current storefront behaviour sit in a collapsed Technical Shopify details section. Product pricing, basket identity, checkout preparation, the account, and the review desk use one rule. Pending, declined, and suspended applications do not receive professional pricing, even when a company location exists. A customer who has not applied can still qualify through one Ordering role on the professional market. A check that cannot be confirmed fails closed. Shopify remains the pricing engine. Decision actions were disabled in that closure. Phase 4E.3 now enables them for an authenticated staff session. An existing eligible professional is shown as professional access active, with the business, company location, professional pricing entitlement, and a statement that an application is not required. A pending applicant shows the pending status, business name, submission date, and a link to the review. Internal notes and the verified address stay read-only.

On 2 December 2026, `customers(query:)` ignored metafield filters, including a filter for a namespace that does not exist, and returned both development customers. Customer JSON metafields are not admin-filterable. The desk does not scan customers. The queue index is the app-owned metaobject `$app:professional_review`. It was created on the development store with admin access `MERCHANT_READ`, Storefront access `NONE`, and Customer Account access `NONE`. The filterable fields are `customer_id`, `status`, `applicant_name`, `business_name`, `email`, and `submitted_at`. A Storefront query for the record was denied. One index record, handle `professional-review-29602650685770`, was created from the pending application for `hello@ikonahair.com`. Its status, names, business, email, and submission time match that metafield. The metafield itself still has `submittedAt` `2026-12-02T08:25:32.619Z`. The index date field stores that instant to the second. No review record was created for `professional@ikonahair.com`. Companies, locations, markets, and both customers were unchanged.

Shopify’s metaobject connection accepts `id`, `type`, `updated_at`, and `display_name` as `sortKey`. It rejected `submitted_at`. The desk requests `updated_at` and then orders the returned page by the stored submission time. A page of 25 is exact for the current queue. Global oldest-first order across later pages is not available from Shopify. Search matches a prefix of the applicant, business, or email, or the exact phrase. A word in the middle of a field is not a supported filter. The live queue showed one pending application, Alexandra Montague, IKONA Acceptance Test Salon, `hello@ikonahair.com`, submitted 2 December 2026 at 08:25. Approved, declined, and suspended filters were empty. Email search returned the same application. Counts were pending 1 and the other statuses 0.

The customer application metafield stays authoritative. A successful submission upserts the deterministic handle `professional-review-{customerNumber}`. A second write for the same status does nothing, so notes, audit history, and the original submission time are not replaced. A different index status is aligned by updating only `status`. An index without an application is left as an orphan. The queue does not scan customers. If the index write fails, the customer still receives pending and the response says the index is incomplete. Opening that one customer on the desk retries the same write. A new development customer has not yet been used to prove the live path. The existing pending application and the existing professional were not changed.

Staff session checks cover the signature, expiry, audience, issuer, destination, and development-store hostname. A missing session, a malformed token, an expired token, and a token for another app returned 401 with `X-Shopify-Retry-Invalid-Session-Request: 1`. A token for another store returned 403. A customer cookie without a staff bearer token returned 401. Responses were `private, no-store` and `noindex, nofollow`. The public homepage still sends `X-Frame-Options: DENY`. The development admin document omits that header so Shopify Admin can frame it. On 2 December 2026 the existing app was released as IKONA Professionals, version `ikona-professionals-8`. Its scopes were unchanged, it added no webhook subscriptions, and the Customer Account client and Storefront token remained present. A live Admin session exchanged an online token. The associated user was id `165258985802`, email `hello@ikonahair.com`, name IKONA Development Admin, and account owner. That identity is enough for a later audit record. `read_users` was not requested. The live screenshots are the `admin-` files in `docs/design/review/phase-4e-desk/`. They are not fixtures.

The customer-details block was released through version `ikona-professionals-11` and is now deferred. It is not a launch-blocking requirement. Versions 9 and 10, and the static version 11, all showed the Shopify card header and the Preview badge. None projected body text into the customer page. Version 11 is the isolation result. The installed Shopify CLI 3.88.0 generated an unmodified `admin_block` Preact template in a temporary directory and did not create another app. That template uses API `2026-07`, `@shopify/ui-extensions` `2026.7.4`, `preact` `^10.29.8`, `@preact/signals` `^2.11.4`, and `export default async () => { render(<Extension />, document.body) }` with `<s-admin-block>` and `<s-text>`. The existing extension kept its name, handle, and uid, changed from API `2026-10` to that template, and rendered only “IKONA Professionals” and “Extension runtime operational.” The released CDN bundle contained that sentence, contained no customer request, and registered `shopify.extend("admin.customer-details.block.render", ...)`. On `hello@ikonahair.com` the card contained only the Shopify header, the Preview badge, remove, and pin. The parent page had no `s-admin-block` from the extension. The one-pixel iframe is Shopify’s hidden extension worker, `iframe-worker`, not the block body. That frame is cross-origin, so its console could not be read from the parent page. The title menu offered “Open app” and did not reveal a body. The parent console showed no extension exception. A temporary development preview listed the extension in Shopify’s Dev Console with no runtime error, and the local process received no console output and no request for the extension module. The card stayed header-only. That preview was stopped and the released version was restored. Pinning was not retested because the body never appeared. Neither customer record was modified. `currentStaffMember` remains unavailable without `read_users`, and Shopify also limits that field to Plus, Advanced, or a finance embedded app. The screenshot is `docs/design/review/phase-4e-desk/admin-customer-block-static-v11.png`. The version 10 captures in the same directory show the same header-only card.

On 2 December 2026 the extension source was moved to `deferred/ikona-professionals-customer`, outside the directory the Shopify CLI releases. Version `ikona-professionals-13` released the existing development app without that extension. Its scopes, webhook configuration, and embedded app address were unchanged. After the release, the `hello@ikonahair.com` customer page no longer showed the block. The embedded IKONA Professionals queue still showed one pending application, Alexandra Montague, IKONA Acceptance Test Salon, submitted 2 December 2026 at 08:25. That check is `docs/design/review/phase-4e-desk/admin-desk-after-block-removal.png`. Rendering and pinning remain unresolved. The preserved source can be investigated later. It is not released again without a separate approval. Phase 4E.2 is formally accepted against this revised scope.

A query for `external_id:ikona-probe-does-not-exist` returned no companies and no locations. The unfiltered queries returned IKONA Test Salon and IKONA Test Salon UK, both with a null external ID. Recovery treats no match as not created, one exact match as safe to resume, and more than one match or a further page as a stop. Uniqueness is not assumed. Shopify’s unquoted company search is not exact: `external_id:ikona-customer-29620304576842` returned the company whose external id is `ikona-customer-29620304740682`. The quoted search returned only the exact id. Decision lookups quote the external id and then require the returned company or location external id to be identical.

Screenshots in `docs/design/review/phase-4e-desk/` include Shopify Admin sessions and local fixtures. Files with `admin-` in the name were captured inside Shopify Admin on the development store. Files with `fixture` in the name are labelled fixtures. The two `local-detail` images are earlier local development reads and predate these refinements. The public storefront keeps `X-Frame-Options: DENY` and `frame-ancestors 'none'`. Only `/admin/professionals` may be framed by `https://admin.shopify.com`. CloudFront is not deployed. Before any deployment, `/admin/professionals` and `/api/admin/professionals` need private behaviours that forward `Authorization`, cache nothing, and do not use the static frame-deny response-headers policy. The public behaviour stays unchanged. Production Grow compatibility remains open.

4E.3 is implemented on the development store. The live evidence is below. It is separate from fixture and unit tests.

4E.4 is accepted on 2 December 2026. Suspension and reinstatement remain the accepted Phase 4E.3B result and were not repeated. Account switching was the remaining check. While hello+phase4e3-approve@ikonahair.com was signed in, the Espresso 20-inch Genius Weft and the basket were £337.50. Signing out cleared the customer session and replaced the basket with an anonymous copy at £375.00. The next hosted checkout showed a guest email field, a Sign in link, no Phase Approve Salon, and a £375.00 total. The previous customer email was not present. No payment was submitted. The evidence is `docs/design/review/phase-4e4/after-basket.png` and `docs/design/review/phase-4e4/after-checkout.png`. A second live Customer Account login was not started, so the Phase 4C two-account gate stays open. The basket regression covers the next signed-in customer receiving that session's company location and not the previous one. A previously issued checkout URL is still not revoked.

#### Phase 4E.3 development-store acceptance

On 2 December 2026 the approved mutations were run only on `ikona-development.myshopify.com`. No production shop, AWS deployment, DNS change, payment, order, scope change, or customer notification was made. `hello@ikonahair.com` remained pending, with `submittedAt` `2026-12-02T08:25:32.619Z`. `professional@ikonahair.com` kept Ordering only assignment `gid://shopify/CompanyContactRoleAssignment/14538539338`. Separate customers were created for the checks.

The staff reviewer on every saved audit entry was `165258985802`. A customer cookie without a bearer token and a malformed bearer token were rejected with 401, `private, no-store`, `noindex, nofollow`, and `X-Shopify-Retry-Invalid-Session-Request: 1`. A local preview cannot run a decision.

`hello+phase4e3-decline@ikonahair.com` was declined with the customer-facing reason “We could not confirm the business details.” The internal note stayed on the review metaobject and was not written to the customer metafield. No company was created. Reopening returned the application to pending and cleared the customer-facing reason. Retail prices read from Shopify were £375.00, £425.00, and £475.00 for `IK-GW-20-001`, `IK-GW-22-001`, and `IK-GW-24-001`.

`hello+phase4e3-concurrent-b@ikonahair.com` was approved after an interrupted market stage was resumed by the same operation. Shopify’s contextual prices for its location were `337.5`, `382.5`, and `427.5` GBP. Those are the professional prices for the £375, £425, and £475 retail variants. The server records the amount Shopify returns. It does not calculate 10 percent. Shopify returned one decimal place for these prices.

`hello+phase4e3-approve@ikonahair.com` was first attached to the Concurrent B company because the unquoted external-id search matched a different customer. That contact was removed, the application was returned to pending, and the lookup was corrected before the application was approved again. The corrected company is `Phase Approve Salon`, external id `ikona-customer-29620304576842`, with its own location and one Ordering only assignment. A second approval request was refused and did not create another company.

`hello+phase4e3-concurrent-a@ikonahair.com` kept its original operation id after the first attempts stopped. One attempt recorded an interrupted market stage. A later attempt failed because the staff access token was rejected, and the claim was not cleared. After the lease, the same operation was resumed and created company `Phase Concurrent A` with external id `ikona-customer-29620304642378`. The professional market `ikona-professional-uk` then contained IKONA Test Salon UK, Phase Concurrent B, Phase Approve Salon, and Phase Concurrent A. The original location was not removed. Two approval requests were started together, but one failed on the staff token before it could add a location, so the overlapping write was not itself the successful pair. The later additions still retained every location already on the market.

Suspension of Phase Approve Salon revoked Ordering only and left the company and location in place. The location’s contextual price remained `337.5` GBP after the role was removed. Reinstatement assigned Ordering only again and Shopify still returned `337.5`, `382.5`, and `427.5` GBP. The Storefront API refused `cartCreate` with a company location: “The customer access token is required when setting a company location.” No professional checkout URL was issued in that pass, and none was paid.

Phase 4E.3A is accepted on 2 December 2026. The authenticated customer hello+phase4e3-approve@ikonahair.com, company Phase Approve Salon, reached Shopify hosted checkout with one IKONA Genius Weft, Espresso, 20 inch. Shopify showed a subtotal of £337.50, free shipping, and a total of £337.50. The development store could not accept payment, and no order was submitted. The evidence is `docs/design/review/phase-4e3a/checkout-professional-337.png`. Phase 4E.3B strengthened suspension on 2 December 2026. Suspending a dedicated IKONA-managed location revokes Ordering only and removes that location from IKONA Professional UK. The customer, company, location, contact, and audit history stay. Another ordering contact, or a location whose external id is not the one created for that customer, keeps the location in the market. The market update uses the existing compare-and-set lock, keeps every other location, and can be resumed. Shopify then returned retail contextual prices for Phase Approve Salon: £375.00, £425.00, and £475.00. The market size fell from 4 to 3. hello@ikonahair.com stayed pending, and professional@ikonahair.com and the two other approved Phase 4E.3 customers kept Ordering only. Reinstatement restored Ordering only and the same location to the market, and was recorded only after Shopify returned £337.50, £382.50, and £427.50. The previously issued checkout was not invalidated. After the store password was entered, a reload, a new tab, and a private session all showed the same Espresso 20-inch line at £375.00, with the customer email and delivery address still present. No payment was submitted. That checkout stayed at £375.00 after reinstatement, so it did not return to the professional price. Purchase prevention is not proven. The Storefront API still cannot revoke a checkout URL. This development-store result does not prove production Grow.

Phase 4E.3B is accepted on 2 December 2026. The same Phase Acceptance customer reached a clean hosted checkout at £337.50, with Phase Approve Salon, free shipping, and no payment. The evidence is `docs/design/review/phase-4e3b/clean-checkout.png`. Checkout preparation now rechecks eligibility, reconciles the company location, and reads the cart again immediately before it returns the checkout URL. An empty `buyerIdentity.email` is not treated as an authentication failure. Suspension then revoked Ordering only, removed Phase Approve Salon from IKONA Professional UK, and left the customer, company, location, contact, and audit history in place. Shopify's contextual prices became £375.00, £425.00, and £475.00. The market size fell from 4 to 3. `professional@ikonahair.com` and the two other approved Phase 4E.3 customers kept Ordering only. Without signing out, the existing session showed retail product prices, a collection from £375.00, a basket reconciled to £375.00, and the account message that professional access is not available. Refreshing the access token did not restore professional eligibility. A newly prepared checkout and the previously issued professional checkout both showed £375.00, the customer email, and no company purchasing context. Neither URL was invalidated, and no payment was submitted. The evidence is `docs/design/review/phase-4e3b/retail-checkout.png` and `docs/design/review/phase-4e3b/issued-checkout-repriced.png`. Reinstatement restored Ordering only and the location to the market only after Shopify returned £337.50, £382.50, and £427.50. A fresh basket and hosted checkout then showed Phase Approve Salon, free shipping, and a £337.50 total. The evidence is `docs/design/review/phase-4e3b/restored-checkout.png`. The Storefront integration cannot explicitly revoke a hosted checkout URL. Removing professional market membership has been demonstrated to reprice an existing checkout to retail. Actual payment enforcement and production Grow compatibility remain pre-launch acceptance gates. Development-store password protection remains enabled.

`hello+phase4e3-repair@ikonahair.com` was submitted with an application and no review index. Opening that customer on the desk created `professional-review-29620304904522` with status pending. The live queue then showed 5 pending, 2 approved, 0 declined, 0 suspended, and 7 applications. The screenshots are the `admin-` files in `docs/design/review/phase-4e3/`. They were captured in Shopify Admin. They are not fixtures.

4E.5 is visually accepted on 2 December 2026. The existing account layout, typography, colours, spacing, and responsive behaviour stay in place. The Professional access panel uses these messages: an existing eligible professional sees “Your professional access is active. You do not need to submit an application.”; a pending application sees “Your application is currently under review.”; an approved eligible application sees “Your application has been approved and your professional pricing is now active.”; an approved application that is not eligible sees “Your application has been approved, but your professional pricing is not currently active. Please contact us for assistance.”; a declined application sees “Unfortunately, we were unable to approve your application.”; a suspended account sees “Your professional access is currently unavailable. Please contact us for assistance.” Application status and professional pricing lead the details. The customer-facing pricing value is “Active” or “Not active”. The submitted date is the London calendar day, and the stored timestamp is unchanged. Eligible professionals use “Explore the professional collection”, which opens `/collections/hair-extensions`. That collection already requests Shopify’s contextual prices for the signed-in company location. No separate collection or price calculation was added. Pending applications keep “View your application”. Declined, suspended, and approved-but-inactive accounts use Contact us. The public contact page is not published, so that action uses the same explanation as the footer. Only a customer-facing decision reason is shown. An approved status does not activate professional pricing. Eligibility stays in `professionalEligibility` on the server, and the account displays that result. The six fixture screens are in `docs/design/review/phase-4e5/`. `/professionals/review` returns 404 outside development, and `/account/review` stays behind the development account flag, which is off in production. Phase 4 development is closed. Phase 4E.6 and Phase 4F stay closed. The launch gates remain open.

4E.6 remains the development-store record of launch gates. It is not the next implementation, and it does not precede Phase 5. Phase 4F stays closed. A later acceptance pass needs its own approval and does not move ahead of content or UAT.

Acceptance: the eligibility rule above is the same for prices, basket identity, and checkout; a claimed operation cannot create two companies; a lost identifier is recovered from `externalId`; internal notes are absent from the customer metafield; the existing two development customers are unchanged; public HTML stays retail; the production Grow caveat remains open until Shopify support or an authorised production read resolves it.

The four Phase 4C launch gates remain open: Customer A to Customer B isolation, previously opened checkout URLs, professional pricing isolation, and live order ownership. Privacy-policy publication, application and decision notifications, distributed submission limiting, and production readiness also remain open.

### Phase 4F — Account and professional journey acceptance

Not started. It stays closed and does not precede Phase 5 or the UAT deployment. It requires a separate approval.

This is an acceptance pass over 4A–4E. It does not add a feature or change the approved retail baselines. It repeats sign-in, session refresh, logout, return navigation, retail basket identity, account orders and addresses, the hosted checkout reviewed in Phase 4C, the application boundary, and, where Phase 4E was built, professional pricing and checkout. Guest catalogue HTML stays retail. Session, eligibility, and personalised prices stay `private, no-store`. The storefront password stays on unless a separate decision removes it. No payment is taken.

Acceptance: the checks above pass; lint, type checking, unit tests, Playwright, and the production build pass; any remaining launch limitation is recorded without reopening the accepted retail milestone.

## Phase 5 — Content, CMS, journal, and SEO

Approved as a plan on 2 December 2026 and divided into 5A–5G. Phase 5A is accepted. Phase 5B is accepted as the local CMS foundation. Phase 5C is visually approved and complete. Phase 5D drafts remain private. Phase 5F visually approves Hair Quality, the Length Guide, Extension Methods, Our Story, Professional Access, and `/professionals` at 320, 390, 768, and 1440px. `docs/design/review/phase-5f/` is that baseline. Content and publication are not approved. Phase 5G has not started. Phase 5 is accepted before any UAT deployment. It follows `docs/decisions/0003-editorial-cms.md` and `docs/SEO-STRATEGY.md`.

Nuxt Content and Nuxt Studio provide the editorial workflow. Publication stays Git-backed until a controlled content-only pipeline is proven. That pipeline must leave infrastructure and application code unchanged. Application and infrastructure deploys keep a manual approval. Storyblok stays deferred. Shopify remains the source for products, variants, prices, inventory, and checkout. Editorial pages do not copy a selling price into content, and they do not calculate a professional discount.

Technical implementation is separate from editorial approval. Workstreams 5A–5F build the CMS, templates, schemas, draft workflow, and SEO behaviour without waiting for final commercial copy. A missing commercial fact is recorded and the public route stays unpublished. It does not stop the technical work. Workstream 5G is the approval and acceptance gate for anything the public site shows.

Drafts may be authored, edited, and privately previewed by authorised people. A draft is absent from public routes, search results, the sitemap, public API responses, and publicly accessible content assets. Preview responses are `private, no-store` and `noindex, nofollow`.

The frozen homepage, shop, collection, product, basket, header, and account designs stay in place. New editorial pages use the existing ivory canvas, Cormorant Garamond display, Montserrat functional type, `ikona-container`, `IkonaSectionHeading`, and `IkonaArticleCard`. Header links for Journal and Our Story stay on their current homepage targets until 5G publishes the destination. The design references in `docs/design/README.md` guide the new layouts and do not override the frozen storefront. Imagery is not extracted from the mockups. No AWS deployment, DNS change, production Shopify connection, payment, or order is part of Phase 5.

The repository must not invent product specifications, sourcing claims, customer testimonials, certifications, hair-longevity guarantees, reviews, delivery promises, or prices. Pack weights already approved for the catalogue are 85 g for a weft and 50 g for nanos and tapes. Catalogue lengths remain 20, 22, and 24 inch.

### 5A — Nuxt Content and AWS Lambda compatibility

Implemented on 3 December 2026 and accepted after the checks below. Nuxt Content 3.17.0 runs on Nuxt 4.7.0 and the bundled Nitro 2.14.0 `aws-lambda` preset, with streaming off. The database uses Node’s built-in SQLite at `/tmp/ikona-content.sqlite`. No AWS stack was deployed. The cold and warm timings below were measured by invoking the local production build, not a deployed Lambda function.

The build processed no editorial files. Both technical fixtures live under `content/editorial/draft/` and are excluded from the collection. The packaged dump `.output/public/__nuxt_content/editorial/sql_dump.txt` contains neither fixture sentence nor either file path. `/__nuxt_content` is a private route. The public content query returns an empty list. The homepage does not include either sentence. `/professionals/review` returns 404.

`/api/content/compatibility` is a local probe. It is `private, no-store` and `noindex, nofollow`, and it returns 404 when `NUXT_PUBLIC_ENVIRONMENT` is `production`, `live`, or `uat`. The deployed stacks use `live` and `uat`. The probe is not linked from a page and it is not a published editorial route.

Eight concurrent first requests in one fresh local process each returned the empty published list in about 31 ms. The first query in a separate local process took 53 ms, and the next query in that process took 1 ms. A new process reusing the completed file also answered. An unfinished `ready = 0` file and an unreadable file are removed before the first query, and the packaged dump is imported again. A stored version from another database format is removed in the same way. A changed checksum that still uses the current database format is imported again by Nuxt Content. The design-system quantity failure was a test synchronisation issue: the click ran before Nuxt hydration had attached the listener, so the value stayed at 1. The test now waits until hydration has finished.

Acceptance: the production build remains Nitro 2 on `aws-lambda` with streaming off, a content query succeeds in that local build, and the unpublished fixtures are absent from the public dump and from the live and UAT probe.

### 5B — Nuxt Studio and authorised editorial management

Accepted on 3 December 2026 as the local CMS foundation. Nuxt Studio is not fully operational. Nuxt Studio 1.8.2 runs with Nuxt Content 3.17.0, Nuxt 4.7.0, and Nitro 2.14.0 `aws-lambda`. The editor evidence, the access gate, the GitHub OAuth configuration, and the outstanding UAT gates are in `docs/EDITORIAL-WORKFLOW.md`.

The local Studio panel opens without a GitHub OAuth application. It lists content, offers a new file, and reports “Using local filesystem”. Screenshots are in `docs/design/review/phase-5b/`. Opening a collection file navigates to `/editorial/<slug>`, which has no page until Phase 5C, so the form for title, description, body, and SEO was not reached. A write into the public collection is refused. A private-file write is accepted by the local content route, and Studio’s own saver does not use that path because an excluded draft is not a collection document. Git-backed save, revert, and publish were not demonstrated. They are a UAT acceptance gate.

The states `draft`, `in-review`, `approved`, and `published` are application conventions. The directory exclude is enforced. `publicationTarget` returns a path only for `approved`, and no route performs that copy or a Git commit. GitHub branch protection, required reviews, and the content-only CircleCI pipeline are not configured.

The production build sets `studio` off. No OAuth client or personal access token is configured. Outstanding items stay open: the Studio document form, Git-backed save and revert, GitHub OAuth, branch protection, and the content-only pipeline.

### 5C — Reusable editorial page, guide, article, and FAQ templates

Visually approved on 3 December 2026. The collection schema covers a page, a guide, a journal article, a journal category, an FAQ, and the journal landing kind. The public source is `editorial/published/**/*.md`. Drafts and private fixtures stay excluded. The shared template renders a private fixture for each layout. The approved journal landing and brand page screenshots, at 320, 390, 768, and 1440 pixels, stay in `docs/design/review/phase-5c/`. No further visual change is approved.

The journal landing uses the editorial serif for the featured heading, a tighter introduction and category block, and a selected category state that is available to assistive technology. The card grid stays one, two, and three columns, with a short row left-aligned. The brand page keeps the full-width hero, centres a 760px reading column, and places the image-and-text block and gallery in a 1,056px column. Text stays left-aligned. The header and footer are unchanged.

Each reviewed fixture has one H1, the shared chrome, and no selling price. `/journal`, `/faq`, `/guides/<slug>`, and `/stories/<slug>` return 404. The same template is used for a published record, and no published record exists. There is no sitemap, and development and production HTML stay `noindex, nofollow`. Studio opens beside the article template and does not list the private fixtures. The document form, Git save, and publish were not demonstrated. Nuxt Studio is not fully operational. GitHub OAuth, branch protection, and the content-only pipeline remain outstanding. Publication status is still a convention. Workstream 5D has not started.

Acceptance: each template renders a private fixture with one H1, the shared chrome, and no selling price, and a fixture cannot be opened on a public route.

### 5D — Brand, customer care, and educational content

Drafted on 3 December 2026. Hair Quality, the Length Guide, Extension Methods, Our Story, and Professional Access were visually approved later as Phase 5F. Colour, hair care, customer care, delivery and returns, and contact remain private and are not that baseline. The private records cover Our story, hair quality, the three extension methods, colour, length, hair care, frequently asked questions, delivery and returns, contact, and a supporting note for professional access. The inventory and the open decisions are in `docs/content/phase-5d.md`. Screenshots are in `docs/design/review/phase-5d/`.

Public publication waits for 5G. The drafts state only the company number, the catalogue names, the approved lengths and pack weights, and the published professional terms. Founding facts, any named person, sourcing or quality claims, method detail beyond the catalogue, shade-name verification, aftercare instructions, the contact route, delivery times and charges, the returns window, VAT wording, and any professional benefit beyond the published 10% stay unanswered. The professional note does not calculate that saving and does not replace `/professionals`. Legal pages and the registered office remain launch items.

The shop, product, shade match, account, and professional application pages are unchanged. Header and footer links are unchanged. An unapproved subject has no public route.

Visual acceptance of the five pages and `/professionals` is recorded in `docs/content/phase-5f.md`. Content acceptance remains open. The planned journal subjects and technical SEO workstream below are not accepted by that visual approval.

### 5E — Journal and article management

Build the journal landing page, article management, categories, and related content. The 12 subjects below are proposed SEO subjects. They are not approved article bodies and they are not validated keyword research. Each can exist as a private draft. Publication of a body waits for 5G.

| Proposed subject | Public body needs approval for |
| --- | --- |
| The complete guide to hair extensions | Method detail beyond the names Shopify returns. |
| Weft vs nano vs tape hair extensions | Any comparison claim. |
| How much do hair extensions cost in the UK? | Any price. A published price is the amount Shopify returns. |
| What are Genius Weft hair extensions? | Any specification beyond the Shopify product. |
| What are nano hair extensions? | Any specification beyond the Shopify product. |
| What are invisible tape extensions? | Any specification beyond the Shopify product. The catalogue name remains Invisi Tapes. |
| How many grams of hair extensions do I need? | Any requirement beyond the approved 85 g weft and 50 g nano and tape pack weights. |
| How to choose your hair extension length. | Any suitability or longevity claim. Lengths remain 20, 22, and 24 inch. |
| How to colour match hair extensions. | Shade-name verification and any result claim. |
| How to care for your hair extensions. | The aftercare instructions. |
| How long do hair extensions last? | A longevity claim. No guarantee is invented. |
| How to choose a professional hair extension supplier. | Any sourcing, certification, or supplier claim. |

Acceptance: the journal can list and preview these drafts in private. None appears on a public route, in the sitemap, or in a public API response before its body is approved.

### 5F — Technical SEO and structured data

Add page metadata, canonical URLs, Open Graph metadata, an XML sitemap, robots directives, and structured data. Development keeps `noindex, nofollow` and the disallow-all `robots.txt`. UAT sends `X-Robots-Tag: noindex` and is not submitted to Search Console. The production index switch stays off. Accounts, basket, search, previews, drafts, and duplicate filter URLs stay out of every sitemap. JSON-LD may describe Organization, WebSite, Product or ProductGroup, Offer, BreadcrumbList, and Article only when the content exists. Offer prices come from Shopify. Review markup is omitted because no reviews have been supplied.

Acceptance: a private draft has canonical and Open Graph fields in its preview and is excluded from the public sitemap. Local development and UAT do not invite indexing. The production index switch is still off. Structured data contains only supplied facts.

The editorial Phase 5F close-out on 3 December 2026 approves only the visual design, responsive layout, and editorial structure named in `docs/content/phase-5f.md`. It does not accept the journal subjects or the technical SEO workstream above, and it does not publish a draft.

### 5G — Content approval and integrated acceptance

Approve each public page and article body. Publish only the approved records. Link those pages to the relevant guides, collections, and products, and allow those commerce pages to link back. Prices in those links stay the amounts Shopify returns. Review every new public layout at 320, 390, 768, and 1440 pixels. Check the keyboard order, focus, headings, alternative text, and contrast. Record performance for the new pages. Local timings are not production evidence.

Acceptance: an unapproved draft remains private. Each published page has a title, description, canonical URL, and Open Graph data, rendered on the server. The approval gap for every withheld page is recorded. Lint, type checking, unit tests, Playwright, and the production build pass. No AWS stack, DNS record, production shop, payment, or order is changed. The launch gates in Phase 8 remain open.

## Phase 6 — UAT deployment

Not started. It begins only after Phase 5 is accepted. The completed storefront, account, professional workflow, and approved editorial content deploy to UAT on AWS. The existing CircleCI `deploy_uat` workflow stays off until that approval. UAT uses basic authentication, `X-Robots-Tag: noindex`, a separate Shopify store, and separate marketing accounts. It is not submitted to Search Console. Production DNS and the production shop stay unchanged. The deployment steps remain in `docs/DEPLOYMENT.md`.

Acceptance: `/api/health` answers through CloudFront, a direct API Gateway call without the origin header is rejected, UAT responds `noindex`, and the deployed build is the accepted Phase 5 build.

## Phase 7 — UAT acceptance, marketing integrations, and analytics

Not started. It follows the UAT deployment. UAT acceptance covers the retail journey, the account, professional eligibility, and the approved editorial pages on the deployed environment. Marketing work is shade-match uploads directly to S3, consent, Klaviyo, and analytics. Existing newsletter subscribers are not imported. The signup site and its DynamoDB table stay outside this repository.

Acceptance: the UAT journey is recorded, consent is in place before a marketing tag loads, and analytics do not receive a professional price, a session cookie, or an application value.

## Phase 8 — Production readiness and launch

Not started. It follows UAT acceptance. This phase covers the field performance, accessibility, and security review, legal approval, the DNS inventory, and a controlled cutover with rollback to the signup record. The production index switch, the public sitemap, and Search Console submission wait for this approval. These launch gates remain open and are not closed by Phase 4E or Phase 5:

- Production Grow compatibility.
- Payment enforcement, including an enabled payment method and a separately approved test payment.
- Hosted checkout URLs that the Storefront integration cannot revoke.
- Customer A to Customer B isolation with two independently authenticated accounts.
- Professional pricing isolation after sign-out and account switching.
- Live order ownership and access-control validation.
- Privacy, terms, cookies, VAT wording, and the registered office.

Acceptance: the gates that have passed are evidenced, the gates that remain open are recorded, and the apex change has its own approval and rollback record.
