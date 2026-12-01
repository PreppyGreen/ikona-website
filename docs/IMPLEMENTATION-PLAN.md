# Implementation plan

Phase 2B is complete. The homepage design is frozen. Phase 3A is approved and frozen. The screenshots in `docs/design/review/phase-3a-final/` are the shop and collection visual baseline. Earlier sets in `docs/design/review/phase-3a/` and `docs/design/review/phase-3a-refinement/` stay in place. Do not change that shop or collection layout, photography, spacing, or typography without a new approval. Phase 3B is complete. Phase 3C is complete and frozen. The basket page, basket drawer, and responsive header in `docs/design/review/phase-3c-refinement/` and `docs/design/review/phase-3c-acceptance/` are the visual baseline. Do not change that layout, photography, colour, or typography without a new approval. Phase 3D is complete. Do not start Phase 4 until its proposed scope is approved.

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

Phase 2A is the design system. Phase 2B is complete. It freezes the homepage and the shared header and footer. The approved screenshots in `docs/design/review/phase-2c/` are the visual regression references for 320, 390, 768 and 1440 pixels. They stay in place. A later visual change needs a new approval before those files are replaced. The official commercial photography, verified shade names, legal pages, and newsletter integration are still outstanding. Journal and account routes stay unpublished. The basket route is private. Shop and collection routes are published in Phase 3A and are frozen. Product routes are Phase 3B.

Phase 2B does not launch the site. It does not deploy, change AWS, or change Shopify.

Technical acceptance, 30 November 2026:

- Lint, type checking, unit tests, browser tests, and the production build passed.
- At 320, 390, 768 and 1440 the homepage has no horizontal overflow.
- Keyboard order starts at Skip to content. Focus is a 2 pixel outline, offset by 3 pixels. Header controls on burgundy use champagne.
- Header utility icons are 30 pixels inside 44 pixel buttons. Primary actions and the focused skip link meet 44 pixels. Desktop navigation labels are 44 pixels high. The shortest label, Shop, is narrower than 44 pixels and remains as approved.
- Hover is limited to a fine pointer: navigation underline, champagne button lightening, collection image scale, and footer social fill.
- Every homepage image has width and height. The hero uses `picture` and `fetchpriority="high"`. Shade images are WebP with `srcset` and `sizes`. Later images are lazy. Display ratios are reserved, so the layout does not wait on the file.
- On 30 November 2026, public HTML did not link to `/shop`, `/journal`, `/account`, or `/basket`. Phase 3A later added links to `/shop` and the published collection routes. Phase 3C publishes `/basket` as a private page. Journal and account stay unpublished.

## Phase 3

Phase 3A is approved and frozen. Phase 3B is complete. Phase 3C is complete and frozen. The basket page, basket drawer, and responsive header in `docs/design/review/phase-3c-refinement/` and `docs/design/review/phase-3c-acceptance/` are the visual baseline. Do not change that layout, photography, colour, or typography without a new approval. Phase 3D is complete. Do not start Phase 4 until its proposed scope is approved. Do not deploy, change AWS, or change production Shopify.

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

Proposed. Not started. Do not implement until this scope is approved.

Customer Account OAuth, orders, addresses, trade applications, and checkout as both a retail customer and an approved company contact. The development store stays the only Shopify shop. Production Shopify, AWS, DNS, catalogue data, inventory, and pricing stay unchanged. The storefront password stays until a separate decision removes it. Public pages stay retail. No payment is taken unless a later approval allows a test order.

The work would publish the account routes only when they can show Shopify’s customer, orders, and addresses, including the empty states. A professional application can be submitted only through the approved Shopify path. It does not invent eligibility or show a trade price on a public page.

Acceptance would cover sign-in, return, sign-out, an order list rendered from Shopify, address rendering, a retail checkout started by a signed-in customer, and the same cache split: public HTML stays retail and account responses stay `private, no-store`.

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
