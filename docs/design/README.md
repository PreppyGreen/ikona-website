# IKONA design references

Professional Luxe — Consumer First. Extract at repository root. These are design references, not production assets. Existing design system and Shopify integration documents take precedence. No existing design-system file is overwritten by this archive.

## Primary references
- [desktop/homepage.png](references/desktop/homepage.png)
- [desktop/product.png](references/desktop/product.png)
- [desktop/basket.png](references/desktop/basket.png)
- [desktop/checkout.png](references/desktop/checkout.png)
- [desktop/professional-access.png](references/desktop/professional-access.png)
- [desktop/journal.png](references/desktop/journal.png)
- [desktop/journal-article.png](references/desktop/journal-article.png)
- [mobile/product.png](references/mobile/product.png)
- [mobile/navigation.png](references/mobile/navigation.png)
- [mobile/professional-access.png](references/mobile/professional-access.png)
- [mobile/homepage.png](references/mobile/homepage.png)
- [mobile/basket.png](references/mobile/basket.png)
- [mobile/journal-article.png](references/mobile/journal-article.png)

## Additional concepts
- [Four-screen desktop board](references/additional/desktop-four-screen-board.png): shop, shade match, professional application and account. Individual crops are in desktop/.
- [Overview concept board](references/additional/overview-concept-board.png): collection, colour and length guides, journal listing/article, story, confirmation, FAQs, contact and mobile concepts. This is a low-detail overview, not a manifest of delivered standalone files; ignore its printed ZIP contents and counts.
- Earlier homepage explorations are in references/alternatives/; do not use them to override the selected direction.

## Outstanding standalone screens
Desktop collection listing, colour guide, length guide, mini basket, signed-in professional product, journal article, story, search, order confirmation, FAQ and contact. Mobile shop, collection, shade match, colour/length guides, professional application, account, journal listing, checkout, mini basket, search and confirmation. Overview tiles are conceptual only.

## Approved homepage

The implemented homepage is frozen. The screenshots in `review/phase-2c/` are the visual regression references at 320, 390, 768 and 1440 pixels. Those files take precedence over the homepage mockups below. Do not replace them unless a new visual change is approved.

## Approved shop and collections

The implemented shop entrance and collection pages are frozen. The screenshots in `review/phase-3a-final/` are the visual baseline at 320, 390, 768 and 1440 pixels, with product-card close-ups. Those files take precedence over the shop and collection mockups below. Do not replace them unless a new visual change is approved. Earlier review sets stay beside them.

## Approved basket

The basket page, basket drawer, and responsive header are frozen. The screenshots in `review/phase-3c-refinement/` and `review/phase-3c-acceptance/` are the visual baseline. Commit `9989856` records that baseline. Phase 3D accepted it and did not add a replacement set. Those files take precedence over the basket mockups below. Do not replace them unless a new visual change is approved. The earlier set in `review/phase-3c/` stays beside them and is not the baseline.

## Phase 4A authentication

The header account control now starts sign-in and sign-out. The screenshots in `review/phase-4a/` show that control on desktop and mobile. They are visually approved and do not replace the frozen homepage, shop, product, or basket baselines.

## Phase 4A acceptance

The live development-store session on 1 December 2026 is recorded in `review/phase-4a-acceptance/`. The files show the signed-in product selection, the basket before and after sign-out, the return to the basket, the signed-in hosted checkout account, and the guest checkout after sign-out. They are evidence of that session. They do not replace the retail baselines, and they are not a Phase 4C branding review. No payment was submitted. Phase 4A is closed.

## Phase 4B account

Closed on 1 December 2026. The screenshots in `review/phase-4b/` are the frozen visual baseline. They do not replace the retail baselines. Live files show the development-store account, including the empty order history. Files with `fixture` in the name are test fixtures, not live orders or addresses. There is no live order-detail screenshot because the retail customer has no orders. The signed-in live pages were not recaptured after the final Sign out placement because that session had ended. The fixture screenshots show the approved placement, order wording, and removal dialog. The approved header and mobile menu are regression checks and stay visually unchanged.

## Phase 4C checkout branding

Closed on 1 December 2026. The settings and limitations are in `SHOPIFY-CHECKOUT-BRANDING.md`. Screenshots in `review/phase-4c/` are the approved development checkout baseline, including the guest checkout after sign-out. They do not replace the retail baselines, and they are not the editor preview. This development-store configuration does not prove production Grow. Approved professional checkout is reviewed after Phase 4E.

## Phase 4D professional applications

Closed on 2 December 2026. The visual design is commit `b00e22d` and the live acceptance is commit `a592b77`. Screenshots in `review/phase-4d/` show the public page, the application form, validation, the confirmation, and a pending account panel at 320, 390, 768 and 1440 pixels. The form, validation, confirmation, and account files are fixtures. They are labelled on the page and they are not live Shopify applications. The live development-store session is in `review/phase-4d-acceptance/`. Those files do not replace the frozen homepage or account baselines.

## Phase 4E.2 professional desk

Formally accepted on 2 December 2026. The read-only desk was the accepted 4E.2 surface. Phase 4E.3 decision screenshots are in `docs/design/review/phase-4e3/`. `admin-queue-pending.png` and `admin-detail-pending.png` were captured inside Shopify Admin on the development store. `admin-customer-block-static-v11.png` shows version `ikona-professionals-11` with a Shopify header and no body. The version 10 files show the same unresolved header. `admin-desk-after-block-removal.png` shows the embedded queue after version `ikona-professionals-13` removed the extension. Files with `fixture` in the name are labelled fixtures. `local-detail-pending.png` and `local-detail-existing-professional.png` are earlier development-store reads through the local preview. They predate these refinements. They do not change the frozen storefront or account baselines.

## Phase 4E.3 professional decisions

Implemented on the development store on 2 December 2026. Screenshots in `review/phase-4e3/` were captured inside Shopify Admin. They show the decision actions, a decline, its audit, a reopen, an interrupted approval, a reinstated approval, the repaired review index, and the live queue. They are not fixtures. Phase 4E.3A accepts the signed-in professional price and hosted checkout display. `review/phase-4e3a/checkout-professional-337.png` shows Phase Approve Salon, hello+phase4e3-approve@ikonahair.com, one 20-inch Espresso Genius Weft, subtotal £337.50, free shipping, and a total of £337.50. Pay now was unavailable and no order was placed. Phase 4E.3B is accepted. `review/phase-4e3b/clean-checkout.png` shows the fresh professional checkout at £337.50 with Phase Approve Salon and free shipping. `review/phase-4e3b/retail-basket.png` and `review/phase-4e3b/retail-checkout.png` show the same signed-in session after suspension, at £375.00 and without a company purchasing context. `review/phase-4e3b/issued-checkout-repriced.png` shows the previously issued professional checkout repriced to £375.00 while the URL stayed open. `review/phase-4e3b/restored-checkout.png` shows the reinstated professional checkout at £337.50. No payment was submitted. The Storefront integration cannot revoke a hosted checkout URL. Purchase prevention is not proven. Phase 4E.5 is visually accepted. The account layout is unchanged. `review/phase-4e5/` shows the six Professional access states. Phase 4E.4 accepts the account switch. `review/phase-4e4/after-basket.png` shows the signed-out basket at £375.00, and `review/phase-4e4/after-checkout.png` shows a guest checkout at £375.00 with no company.

## Phase 5F editorial pages

Visually approved on 3 December 2026. The screenshots in `review/phase-5f/` are the visual regression baseline at 320, 390, 768, and 1440 pixels for Hair Quality, the Length Guide, Extension Methods, Our Story, and the private Professional Access draft. The approval covers design, responsive layout, and editorial structure. It does not approve the copy for publication or the development photographs. Do not replace those screenshots. `/professionals` remains the only public professional page.

The public `/professionals` page was refined after that baseline. Professional access in the header opens `/professionals`. Review screenshots at 320, 390, 768, and 1440 pixels are in `review/professionals-engagement/`. The Phase 5F files are unchanged. This refinement does not approve the copy for publication. The hero photograph shows a stylist fitting hair extensions.

## Implementation constraints
Use official logo, burgundy #400D18, deep burgundy #28080E, champagne #E3C99B, ivory #FAF7F2. Serif display and existing approved sans-serif functional typography. Consumer shopping first; professional access secondary. Shopify is authoritative for prices, inventory and eligibility. Hosted checkout only. Fixed pack weights 85g weft and 50g nanos/tapes. Six provisional shades, three lengths. No invented reviews, claims, delivery promises, wishlist or unapproved products. All imagery is provisional. Do not extract commercial imagery from mockups. Keep these files outside public/. Review with owner before implementation.
