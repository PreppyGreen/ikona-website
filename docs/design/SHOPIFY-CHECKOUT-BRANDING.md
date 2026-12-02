# Shopify checkout branding

Configured on 1 December 2026 for the IKONA Development store only (`ikona-development.myshopify.com`). The published profile is “IKONA Development configuration” (`gid://shopify/CheckoutProfile/15793357130`). The hosted checkout screenshots were approved the same day, and Phase 4C is closed. This development-store result does not prove what the production Grow subscription will allow.

The Checkout Branding API is not available on this Grow App Development plan. The settings were applied in the checkout editor. No extra API scopes were added. Shipping, delivery, payment, inventory, and orders were not changed. No payment was submitted.

## Applied configuration

| Setting | Value |
| --- | --- |
| Logo | `public/brand/ikona-checkout-wordmark-burgundy.png` |
| Logo file | 1024×196, transparent, ink `#400D18` |
| Displayed logo width | 200px, kept after review at 320, 390, 768, and 1440 |
| Logo alignment | Left on checkout. The hosted sign-in screen centres it. |
| Header background | `#FAF7F2` |
| Header accent | `#400D18` |
| Main background | `#FAF7F2`, stored as that palette colour |
| Order summary background | `#EBE1D5` |
| Order summary accent | `#400D18` |
| Button colour | `#400D18` |
| Link accent | `#400D18` |
| Error colour | `#7A231C` |
| Input fields | Opaque. Transparent is off. |
| Heading font | Cormorant |
| Body font | Montserrat |
| Checkout layout | One-page |
| Background images | None |

The hosted checkout measured the logo at 200×38 pixels. Headings such as Contact, Delivery, and Payment use Cormorant. Labels, fields, and the product name use Montserrat. The page and header backgrounds are `rgb(250, 247, 242)`. The order summary is `rgb(235, 225, 213)`. Links, including Sign in, Privacy policy, and Cookies, are `rgb(64, 13, 24)`. Fields are opaque white.

## Differences from the approved design

- Cormorant Garamond is not in Shopify’s font list. Cormorant is, and it is the heading font. EB Garamond and Garamond are also listed and were not used.
- Button label colour, field border colour, corner radius, and custom font files are not available. Shopify keeps its own label colour. The field border is not `#D9CFC3`.
- The Pay now control is disabled because the development store cannot accept payments. Its rendered fill is a light warm colour at half opacity, so the burgundy button fill was not visible on an enabled button. The saved setting is still `#400D18`.
- The error colour is saved as `#7A231C`. A live validation message was not produced, because submitting the checkout would have been a payment attempt.
- Header and main background images cannot be added. None is set. The order summary image is empty.
- The hosted customer sign-in screen uses the logo, Cormorant for “Sign in”, and the burgundy link colour. Its page background stays white, and the logo is centred rather than left-aligned.
- Champagne `#E3C99B` is not used. The approved header is ivory, with the burgundy wordmark.

## Backup and rollback

“Backup before IKONA branding” is an unpublished draft. It has a Publish action and is not the active configuration. Do not publish it unless the branded checkout is being rolled back.

To restore the previous appearance, publish that draft from Settings > Checkout. Publishing it makes the branded configuration a draft. The original unbranded checkout is also recorded in `docs/design/review/phase-4a-acceptance/hosted-checkout-signed-in-identity.png` and `hosted-checkout-line.png`.

## Reproducing this on the production store

Use the production checkout editor only after a separate approval. Do not treat this development store as proof of the production Grow plan.

1. In Settings > Checkout, duplicate the active configuration and name the copy before editing.
2. Edit the published configuration.
3. Upload `public/brand/ikona-checkout-wordmark-burgundy.png`. Set the width to 200 pixels and the alignment to Left.
4. Set the header and main backgrounds to `#FAF7F2`, and the header accent, link accent, button, and order-summary accent to `#400D18`.
5. Set the order-summary background to `#EBE1D5`. Leave its image empty.
6. Turn Transparent off for input fields. Set the error colour to `#7A231C`.
7. Set headings to Cormorant, or to Cormorant Garamond if the production list includes it. Set the body to Montserrat.
8. Keep one-page checkout. Do not add a background image.
9. Save the published configuration. Leave the backup unpublished.

## Visual acceptance

The evidence is in `docs/design/review/phase-4c/`. These are hosted Shopify pages, not the editor preview and not fixtures. The editor preview uses sample data and a £385.00 total. The live basket was IKONA Genius Weft, Espresso, 20 inches, quantity 1, at £375.00.

| File | What it shows |
| --- | --- |
| `checkout-configurations-backup.png` | Active configuration and the unpublished backup before editing |
| `checkout-configurations-saved.png` | The same backup unpublished after the branded configuration was saved |
| `hosted-checkout-guest-1440.png` | Guest checkout at 1440, cropped above a repeated capture band |
| `hosted-checkout-guest-1440-payment.png` | Guest payment section, including the disabled Pay now control |
| `hosted-checkout-guest-768.png` | Guest checkout at 768, summary collapsed |
| `hosted-checkout-guest-390.png` | Guest checkout at 390, summary collapsed |
| `hosted-checkout-guest-390-summary-open.png` | The same checkout with the summary expanded |
| `hosted-checkout-guest-320.png` | Guest checkout at 320. The 200px logo fits without horizontal overflow. |
| `hosted-checkout-signed-in-1440.png` | Signed-in retail checkout |
| `hosted-sign-in-320.png`, `hosted-sign-in-390.png`, `hosted-sign-in-768.png`, `hosted-sign-in-1440.png` | Shopify-hosted customer sign-in |
| `hosted-checkout-guest-after-sign-out-1440.png` | Guest checkout after the corrected sign-out. Contact and delivery are empty. |

At 200 pixels the wordmark is clear and left-aligned, with space at 320 pixels. The width was not changed. The logo, ivory page, stone summary, opaque fields, and product image remain readable. No horizontal overflow was measured.

## Customer isolation

The first sign-out on 1 December 2026 removed the customer from the cart but left the delivery address. The Storefront cart returned that address with `oneTimeUse: false`. The email and phone were already empty, and there was no purchasing company. The hosted checkout form showed the address, and its page source also kept it as the billing address. Browser autofill was not the source: shipping methods were already calculated before anyone typed in the form.

Clearing the delivery addresses emptied the form, but the same checkout page still contained the billing address. Creating a new cart with only the merchandise and quantity produced a checkout with no name, email, or address. Sign-out now does that. It detaches the customer and clears delivery addresses on the old cart, then stores a new anonymous cart. A guest who never signs in keeps an address entered on that guest cart. A session that ends without the logout route releases the cart on the next basket request.

Checked again after that change, in the same browser, with no payment and without clearing the basket:

- Signed-in checkout for `hello@ikonahair.com` showed that email, Test Customer, 3 Test Lane, London, SW1A 2AA, and IKONA Genius Weft, Espresso, 20 inches, quantity 1, at £375.00.
- Storefront sign-out returned to the shop with a Sign in link. The basket remained one pack at £375.00.
- The next guest checkout used a different checkout. The email, name, address, city, and postcode were empty. The page source did not contain the previous address or customer name. The only `hello@ikonahair.com` text was the shop contact address. Shipping methods were not listed. Contact, Delivery, and Payment used Cormorant at 20 pixels. The logo was 200 by 38 pixels. The evidence is `hosted-checkout-guest-after-sign-out-1440.png`.
- A second customer was not signed in. Another email code would have been required, so that check was not run.

The earlier guest screenshots were captured after Cormorant and Montserrat had been saved. They were not replaced. The signed-in summary headings are Montserrat at 14 pixels. The guest section headings are Cormorant.

Personal-details edit mode was opened while signed in. The heading stayed 124 pixels below a 108 pixel header at 390, 785, and 1440 pixels. The existing 120 pixel scroll margin clears it. The account design was not changed.

The signed-in checkout displayed the store’s existing Standard method as free and Express at £6.99, with Shopify’s own date ranges. Those rates are provisional. This phase did not configure shipping.

## Outstanding launch requirements

- Production checkout branding, after a separate approval. This development configuration is not that approval.
- UK delivery rates and delivery estimates. The development store currently shows free standard delivery and express delivery at £6.99. Those rates are provisional, not approved commercial rates.
- VAT presentation. The development shop has taxes included. The final checkout wording is still a launch check.
- Payment methods. This store cannot accept payments, so an enabled burgundy button and a completed payment were not seen.
- Returns, refunds, privacy policy, and terms. They are unpublished.
- A dedicated checkout domain. That is a Shopify Plus capability. Connecting a primary domain is a later DNS decision.
- Order confirmation and notification branding. Confirmation was not opened, because that needs a test order. The notification logo is a separate Notifications setting.
- An end-to-end test purchase, live order history, and order isolation against real orders.
- A customer-care route for the read-only email and telephone.
- Cleanup of the 3 Test Lane address, including the address name “Test Customer”.
- Development-store password protection, and the missing Storefront cart-customer read. `unauthenticated_read_customers` was not added.
- A second customer signing in after this retail customer. Customer A to Customer B isolation has not been tested with two independently authenticated accounts.
- A Shopify checkout URL that was already opened. The Storefront API cannot revoke it. Carts expire 30 days after their last update, and a buyer or address update starts that period again. Removing the lines would discard the retained merchandise. Sign-out stops the storefront from offering the old URL. Whether that URL still shows billing or delivery information has not been rechecked, and this gate has not passed.
- Professional pricing and eligibility after sign-out and after switching accounts. Phase 4E.2 does not change the storefront, and this gate has not passed.
- Live order ownership and access-control validation. The retail customer has no orders, and this gate has not passed.
