# Launch checklist

This checklist is not complete. Phase 2B is complete and does not launch the site.

Phase 2B leaves these dependencies in place:

- Homepage photography in `config/homepage/imagery` is provisional development photography. It is not approved commercial photography.
- Shade photographs are provisional extracts. They are not a commercial colour reference and they are not in Shopify.
- Shade names and codes in `config/catalogue/shades.json` are a working set. They still need verification against the live products.
- Homepage sentences in `shared/content/homepage.ts` are proposed copy.
- The newsletter form does not submit, does not store an address, and is not connected to the separate signup application.
- Privacy policy, terms, cookie policy, and cookie preferences are unpublished. Cookie preferences says consent settings are not available.
- The shop entrance and the four collection routes are published and frozen. Product, search, account, basket, journal, Our Story, and professional application pages are unpublished.
- The VAT registration number is omitted. The registered office address is not shown.
- The approved homepage screenshots in `docs/design/review/phase-2c/` are the homepage visual regression references. The approved shop and collection screenshots in `docs/design/review/phase-3a-final/` are the catalogue visual baseline. Replacing either set requires a new visual approval.

Launch still requires:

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
