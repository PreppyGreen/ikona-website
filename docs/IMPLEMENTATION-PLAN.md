# Implementation plan

Phase 2B is complete. The homepage design is frozen. Phase 3 is amended below and is not approved. Phase 3A has not started. Each later milestone starts only after the one before it is approved.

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

Phase 2A is the design system. Phase 2B is complete. It freezes the homepage and the shared header and footer. The approved screenshots in `docs/design/review/phase-2c/` are the visual regression references for 320, 390, 768 and 1440 pixels. They stay in place. A later visual change needs a new approval before those files are replaced. The official commercial photography, verified shade names, legal pages, and newsletter integration are still outstanding. Shop, product, journal, basket, and account routes stay unpublished.

Phase 2B does not launch the site. It does not deploy, change AWS, or change Shopify.

Technical acceptance, 30 November 2026:

- Lint, type checking, unit tests, browser tests, and the production build passed.
- At 320, 390, 768 and 1440 the homepage has no horizontal overflow.
- Keyboard order starts at Skip to content. Focus is a 2 pixel outline, offset by 3 pixels. Header controls on burgundy use champagne.
- Header utility icons are 30 pixels inside 44 pixel buttons. Primary actions and the focused skip link meet 44 pixels. Desktop navigation labels are 44 pixels high. The shortest label, Shop, is narrower than 44 pixels and remains as approved.
- Hover is limited to a fine pointer: navigation underline, champagne button lightening, collection image scale, and footer social fill.
- Every homepage image has width and height. The hero uses `picture` and `fetchpriority="high"`. Shade images are WebP with `srcset` and `sizes`. Later images are lazy. Display ratios are reserved, so the layout does not wait on the file.
- Public HTML does not link to `/shop`, `/journal`, `/account`, or `/basket`.

## Phase 3

Amended commerce plan, awaiting approval. Do not start Phase 3A until it is explicitly approved. Do not start 3B, 3C, or 3D until the preceding milestone is approved. Do not deploy, change AWS, or change production Shopify.

The homepage visual design stays frozen. Shop and collection links may be added to the existing header and homepage cards once those routes exist. Layout, photography, colour, and typography on the homepage stay as approved.

Shopify on `ikona-development.myshopify.com` is the commerce source. Public pages show retail GBP amounts returned for GB. The repository must not hard-code a selling price or calculate a professional price. Provisional development imagery and shade names stay labelled as provisional. Final commercial photography is not required to begin.

A missing Shopify record and a Shopify API failure are different outcomes. A handle the store does not have is a 404 and fails closed. A timeout, an HTTP error, or an unavailable API shows an error state and does not pretend the catalogue is empty.

### Phase 3A — Shop and collection pages

For approval. This milestone publishes the retail catalogue listing only.

#### Routes

| Route | Shopify handle | Role |
| --- | --- | --- |
| `/shop` | None | Editorial shop entrance. It does not list products. |
| `/collections/hair-extensions` | `hair-extensions` | Canonical listing of all three products. |
| `/collections/genius-wefts` | `genius-wefts` | Genius Weft only. |
| `/collections/nano-extensions` | `nano-extensions` | Nanos only. The frozen homepage label remains “Nanos”. |
| `/collections/invisi-tapes` | `invisi-tapes` | Invisi Tapes only. |

The first implementation reads these handles from the Storefront API before the routes are published. The read-only catalogue plan already found them present. A later read that does not find a handle omits that route.

Product URLs are `/products/genius-weft`, `/products/nano-extensions`, and `/products/invisi-tapes`. Phase 3A links to them. Phase 3B publishes the pages. Until 3B is approved those links fail closed, so 3A is not a finished shopping journey on its own.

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
- H1 “Shop”.
- One short introduction in the reading width. It uses the existing homepage collection tone and adds no sourcing, longevity, or delivery claim.
- Three editorial collection cards, the same photography and titles as the homepage: Genius Wefts, Nanos, Invisi Tapes. Each card links to its method collection.
- One text link, “Shop all hair extensions”, to `/collections/hair-extensions`.
- Below 48rem the cards are the homepage row. From 48rem they are three columns.

`/collections/hair-extensions`:

- Eyebrow “Shop”.
- H1 from the Shopify collection title, with the editorial fallback “All hair extensions”.
- A short introduction, then three product cards.
- One column below 48rem, two from 48rem, three from 64rem.
- No filter bar, sort control, or pagination. The card data can later accept a shade or length constraint without adding that interface now.

Each method collection uses the same product card and a method-specific H1 and introduction. It renders the one product Shopify returns for that handle. It does not repeat the other two products.

#### Product card

One card represents one product, never one variant. Three cards cover the catalogue, not 54.

Each card contains:

- The existing development lifestyle photograph at 4:5, with square corners. Alternative text keeps the provisional wording. A missing photograph uses the design-system empty frame, “Photograph to be supplied”.
- Product name from Shopify.
- Short description. Use the Shopify description when it exists. Until then, the method collections may reuse the three approved homepage lines. Do not write a new specification.
- Starting price through `IkonaPrice`: the lowest retail variant amount Shopify returned, introduced as “From”. No amount from `config/catalogue/products.json` is rendered.
- Shade previews for the distinct shades on that product, using `IkonaShadeImage`. Names stay available to assistive technology. The row does not become a variant list.
- Lengths as one line of the distinct Shopify length values, “20, 22 and 24 inch” while those are the values returned.
- Pack weight as one line. The Shopify metafields for this are empty, so the card uses the configured pack weight, 85 g or 50 g, and the page does not present it as a measured laboratory result.
- One link, “View product”, to `/products/{handle}`. When the product route exists, the whole card is that link and there is no second anchor.

The card is quiet: ivory, no shadow, no radius, and the homepage hover treatment on the image, title, and link. It reuses `IkonaPrice`, `IkonaShadeImage`, and `IkonaTextLink`. `IkonaProductCard` supplies the structure where it already matches. It does not gain a hard-coded price.

#### Visual acceptance

Review at 320, 390, 768, and 1440 pixels before 3A is accepted:

- `/shop` reads as an editorial entrance. It contains three collection cards and no product prices.
- `/collections/hair-extensions` shows three product cards. A phone shows one column, a tablet two, and 1440 three.
- Each method collection shows one card.
- Shade names remain readable. Prices are the Shopify “From” amounts. No variant is given its own card.
- No horizontal overflow. Focus outlines and 44 pixel targets match the homepage.
- The homepage screenshots in `docs/design/review/phase-2c/` still match. Header and homepage links may be added. The frames, type, and colour do not change.
- A missing collection is a 404. A failed Shopify request shows an error, not an empty shop.

### Phase 3B — Product detail pages

Starts only after 3A is approved.

Publish `/products/genius-weft`, `/products/nano-extensions`, and `/products/invisi-tapes`, confirmed against the Storefront handles.

Each page includes a responsive gallery, shade selection from Shopify shade references, length selection, imagery for the selected variant, the Shopify price for that variant, pack weight, quantity, and variant availability. Add to basket confirms the retail line that was added. It does not open checkout on its own. A mobile sticky bar repeats the selected shade, length, price, and action once the main action leaves the viewport. The exact threshold is set with the page. A direct link selects a variant by shade and length without inventing a second canonical URL. The clean product URL stays canonical.

Accordions render only approved Shopify content. Empty guidance metafields stay empty. The page does not invent specifications, quality claims, reviews, or delivery terms. SEO title, description, and product structured data use the Shopify product and the selected retail price. The global `noindex` remains until publication is approved.

### Phase 3C — Basket and checkout integration

Starts only after 3B is approved.

The basket is persistent in the browser and the cart identifier is stored and updated only on the server. The header basket icon shows the Shopify line quantity when the session has one. The page supports quantity changes, removal, an empty state, and a fresh read of stock and price before checkout. Shopify warnings and user errors stay visible. Merchandise amounts are the VAT-inclusive GBP amounts Shopify returns. The page does not add VAT and does not calculate a total.

Checkout is the HTTPS Shopify URL from the existing retail cart flow. The development live-write guard remains the gate for validation commands that mutate a cart. The storefront basket used by a shopper on the development store is separate from that command: it still refuses every domain other than `ikona-development.myshopify.com`, and it is not enabled for production. No replacement checkout is built.

Professional basket behaviour stays on the existing private account routes. Phase 3C does not require a new professional-pricing validation.

### Phase 3D — Commerce technical acceptance

Starts only after 3C is approved.

Accept the retail journey from `/shop` to a collection, a product, a basket line, and the Shopify checkout handover. Capture shop, collection, product, and basket screenshots at 320, 390, 768, and 1440. Check keyboard order, focus, contrast, and 44 pixel targets. Check titles, descriptions, canonicals, and the continued global `noindex`. Check loading, empty, unavailable, and error states, including a missing record as 404 and an API failure as an error. Check image dimensions, reserved ratios, and no horizontal overflow. Repeat retail and professional cache isolation: public HTML stays retail, and a professional response stays `private, no-store`. Compare the homepage with `docs/design/review/phase-2c/`. Run lint, type checking, unit tests, browser tests, and the production build.

### Constraints for every milestone

- Frozen homepage visual design.
- IKONA development store only.
- Shopify remains the commerce source.
- No hard-coded catalogue prices and no locally calculated professional prices.
- No production deployment, AWS change, or production Shopify change.
- Provisional imagery and shade names stay documented.
- Final commercial photography is not a precondition.

## Phase 4

Customer Account OAuth, orders, addresses, trade applications, and checkout as both a retail customer and an approved company contact.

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
