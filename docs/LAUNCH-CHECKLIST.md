# Launch checklist

This checklist is not complete. Phase 1 does not launch the site.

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
