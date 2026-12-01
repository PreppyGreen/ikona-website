# Launch checklist

This checklist is not complete. Phase 2B is complete and does not launch the site.

Phase 2B leaves these dependencies in place:

- Homepage photography in `config/homepage/imagery` is provisional development photography. It is not approved commercial photography.
- Shade photographs are provisional extracts. They are not a commercial colour reference and they are not in Shopify.
- Shade names and codes in `config/catalogue/shades.json` are a working set. They still need verification against the live products.
- Homepage sentences in `shared/content/homepage.ts` are proposed copy.
- The newsletter form does not submit, does not store an address, and is not connected to the separate signup application.
- Privacy policy, terms, cookie policy, and cookie preferences are unpublished. Cookie preferences says consent settings are not available.
- The shop entrance and the four collection routes are published and frozen. Product pages for the three development products passed their regression checks on 1 December 2026. The basket page, basket drawer, and responsive header were approved and frozen on 1 December 2026. Phase 3D accepted that retail journey on the same day. The customer account is complete and frozen in Phase 4B. `docs/design/review/phase-4b/` is the visual baseline. Fixture screenshots are not live Shopify validation. These launch items remain: live populated order history and order details; order ownership and cross-customer isolation against real order data; an end-to-end test purchase; a customer-care route for the read-only email and telephone; cleanup of the development test address at 3 Test Lane, London, SW1A 2AA; and the existing development-store and infrastructure limitations. Search, journal, Our Story, and professional application pages are unpublished.
- Three product-page ideas are recorded and are not required for this phase: “Notify me when available”, a more compact mobile gallery, and an enlargement control on the main photograph.
- The VAT registration number is omitted. The registered office address is not shown.
- The approved homepage screenshots in `docs/design/review/phase-2c/` are the homepage visual regression references. The approved shop and collection screenshots in `docs/design/review/phase-3a-final/` are the catalogue visual baseline. The approved basket screenshots in `docs/design/review/phase-3c-refinement/` and `docs/design/review/phase-3c-acceptance/` are the basket visual baseline. Replacing any of these sets requires a new visual approval.
- The development-store password can still stop an unauthorised browser at the Shopify password page. Phase 3D did not remove it. The unlocked checkout on 29 November 2026 recorded the hosted line: IKONA Genius Weft, Espresso, 20 inch, quantity 1, GBP. On 1 December 2026 an already authorised browser reached hosted checkout without the password page. Contact showed hello@ikonahair.com as the signed-in account, and the same Espresso 20 inch line at £375.00. After storefront sign-out, the same browser showed a guest email field and a Sign in link, with the line still at £375.00. Pay now was disabled because the store cannot accept payments. No payment was taken. The Storefront API still cannot read the cart customer without `unauthenticated_read_customers`, and that scope was not added. The evidence is in `docs/design/review/phase-4a-acceptance/`. `npm run validate:shopify` still leaves its `basket` check as `not-run` unless the development live-write guard is set. The storefront basket tests are a separate path and do not replace that command. The CloudFront template was not deployed.
- Local development timings recorded on 1 December 2026 are indicative only. They are not production performance evidence. Homepage load was 172 ms, the all-extensions collection 314 ms, and the Genius Weft product 129 ms, on a warm local server at 1440 pixels.
- The Phase 3D limitations above remain launch dependencies. Commit `553edd8` closed the retail commerce milestone, and these items do not reopen it.
- Phase 4C is accepted and closed for the IKONA Development store. The approved branding is in `docs/design/SHOPIFY-CHECKOUT-BRANDING.md`, and the hosted screenshots are in `docs/design/review/phase-4c/`. Sign-out copies the merchandise into a new anonymous cart. These launch checks remain, and none of them has passed: production checkout branding; delivery rates and delivery estimates; VAT presentation; payment methods and the appearance of an enabled payment button; legal policies; notification branding; the checkout hostname and plan limitations; an end-to-end test purchase; populated order history with order-ownership and access-control validation; Customer A to Customer B isolation with two independently authenticated accounts; previously opened Shopify checkout URLs that can still retain billing or delivery information; and professional pricing and eligibility isolation after sign-out and account switching. The Storefront API has no operation that revokes a checkout URL already issued. A cart expires 30 days after its last update, and updating it starts that period again. Removing its lines would discard the merchandise the basket is required to keep. The storefront stops linking the old URL. That is not the same as Shopify invalidating it. The development store currently shows free standard delivery and express delivery at £6.99. Those rates and their date ranges are provisional, not approved commercial rates. No payment was taken. This development-store result does not prove production Grow. Approved professional pricing is reviewed after Phase 4E.

Launch still requires:

- Product content that Shopify does not yet return. On 30 November 2026 the development products had empty descriptions, hair type, hair quality, benefits, specifications, aftercare, application guidance, and pieces per pack. The only application text returned was the method name: Weft, Nano, or Tape. Shade matching and the length guide are not published. Do not invent this copy. The pages use the approved one-line introductions until Shopify has a description.
- VAT wording follows `NUXT_SHOPIFY_TAXES_INCLUDED` for each environment. On 30 November 2026 a read-only Admin query of the development shop returned `taxesIncluded: true` and GBP. The product server checks that fact once per process and shows “Including VAT” only when the flag and Admin agree. It does not call Admin on every product page, and it does not change Shopify tax settings.
- Approved logo, fonts, photography, and company details are supplied.
- Legal pages are approved.
- Shopify Grow is confirmed by the Phase 1B spike, including trade pricing on the production subscription rather than only on a development store.
- Catalogue data and stock are in Shopify. No price is hard-coded.
- Retail and approved-trade checkouts have been completed on the hosted checkout.
- Nuxt Content checks in `docs/IMPLEMENTATION-PLAN.md` have passed.
- The global `noindex` meta tag and the disallow-all `robots.txt` are replaced only for pages that should be indexed.
- UAT remains `noindex` and uses a separate Shopify store and separate marketing accounts.
- The signup DNS inventory is written down, and the apex change has its own approval and rollback record.
- Existing newsletter subscribers are not imported.
- Field Core Web Vitals, accessibility, and the security review are recorded.
- Alarms have a confirmed email subscription.
- The origin secret in the deployed environment is not the empty default.
