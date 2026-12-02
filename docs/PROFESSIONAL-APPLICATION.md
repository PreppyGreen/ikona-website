# Professional application

Phase 4D is complete. The visual design is commit `b00e22d` and the live acceptance is commit `a592b77`. It does not approve an application, grant eligibility, or change a price. Completion is not production approval.

## Metafield

The application is one JSON metafield on the Shopify customer. An absent metafield means the customer has not applied. The namespace is `$app:ikona` because Shopify only allows merchant-read access on an app-owned namespace. An ordinary `ikona` namespace was rejected.

| Field | Value |
| --- | --- |
| Namespace | `$app:ikona` |
| Key | `professional_application` |
| Type | `json` |
| Schema version | `1` |

Schema version 1 contains:

- `schemaVersion`: `1`
- `status`: `pending`, `approved`, `declined`, or `suspended`
- `submittedAt`: server timestamp
- `email`: the authenticated customer email
- `firstName`, `lastName`
- `businessName`
- `professionalType`: `salon-owner`, `salon-stylist`, `independent-stylist`, `mobile-stylist`, or `other`
- `postcode`: a normalised UK postcode
- `methods`: one or more of `genius-wefts`, `nano-extensions`, `invisi-tapes`
- `instagram`: a profile name, or `null`
- `website`: an `https` URL, or `null`
- `declarationAcceptedAt`: server timestamp

A new submission is always `pending`. That status is assigned by the server. The browser cannot set it. A later submission does not create a second application and does not replace `pending`, `approved`, `declined`, or `suspended`. An unreadable value is left unchanged.

## Access

| API | Access |
| --- | --- |
| Admin | `MERCHANT_READ` |
| Storefront | `NONE` |
| Customer Account | `READ` |

Staff can read the value in Shopify admin. The stored Storefront access is `NONE`. A Storefront query for the field was refused with `ACCESS_DENIED`, and it returned no application value. The customer account can read it and cannot write it, so a customer token cannot change the status or eligibility.

Creating the definition and writing a value need the Admin `write_customers` scope. On 1 December 2026 that scope was present on the IKONA Development store. The definition was created there with the access below. No customer application value was written. `npm run shopify:application:plan` remains read-only.

No company, company contact, ordering location, or role is created. `professionalEligibility` is unchanged. No confirmation email is sent, and no review timeframe is promised.

## Routes

`/professionals` is public. `/professionals/apply` and `/api/account/professional-application` require the existing customer session and are `private, no-store`. A guest is sent to the existing sign-in and returned to `/professionals/apply`. `/professionals/review` is a development fixture. It is not available in production and it is not linked from the site.

The submission checks the site origin, validates the body on the server, and limits new submissions to five in ten minutes for each customer. That limiter lives in the memory of one server process. It is not shared across Lambda instances, and this phase does not add a distributed store for it. Application values are not written to logs, analytics, or a shared cache. A failed read or write returns unavailable and does not show a decision.

A new application is written with Shopify compare-and-set. `compareDigest` is `null`, so the write succeeds only when that metafield is still absent. If another request creates it first, the mutation does not replace the stored application or its review decision.

`/professionals/review` is rendered only when `import.meta.dev` is true. The production build returns 404 for it. The fixture uses an example address and does not read a live customer.

## Read-only review desk

Phase 4E.2 adds `/admin/professionals` for staff. It is not the storefront. The development app was released on 2 December 2026 and a live Admin session read the queue. Phase 4E.2 is formally accepted. The customer-details extension remains deferred and is not a launch requirement. The public framing rules are unchanged except on that document, which may be framed by `https://admin.shopify.com`. Staff routes require a Shopify Admin session token and are `private, no-store`. A customer session is not accepted.

The queue reads the app-owned metaobject `$app:professional_review`. It was created with admin access `MERCHANT_READ`, Storefront access `NONE`, and Customer Account access `NONE`. Its status, name, business, email, customer id, and submission time are filterable. Internal notes, the verified address, the operation claim, and the audit history stay on that record and are not available to the Storefront API. The customer application metafield remains authoritative. A successful submission upserts `professional-review-{customerNumber}`. The write is skipped when the status already matches, so notes, audit history, and the submission time stay in place. A different status updates only the status field. An index without an application is left as an orphan. If the index write fails, the customer still receives pending and the response records the index as incomplete. Opening that customer on the desk retries the write. The queue does not scan customers.

Phase 4E.3 enables the decision actions for an authenticated staff session. A customer session and a local preview cannot run them. Product pricing, basket identity, checkout preparation, the account, and the desk use one rule. A pending, declined, or suspended application does not receive professional pricing, even when a company location exists. A customer who has not applied can still qualify through one Ordering role on the professional market. A check that cannot be confirmed fails closed. The customer metafield compare-and-set claim records the operation, and an interrupted claim is resumed by one writer. Internal notes stay on the review record. The customer-facing reason is stored on the application. Shopify remains the pricing engine. Phase 4E.4 is accepted: sign-out replaces a professional basket with an anonymous retail copy, and checkout preparation does not keep the previous company location.

The development app is named IKONA Professionals. `shopify.app.toml` links to the existing app. Versions through `ikona-professionals-11` included the customer-details block. Version 11 uses the current Shopify CLI admin-block template, API `2026-07`, and a static sentence, “Extension runtime operational.” That sentence was in the released bundle and did not appear in the customer card. The parent console and a temporary development preview reported no extension error. The worker frame is cross-origin, so its console could not be read. Pinning was not retested because the body never appeared. The source is preserved at `deferred/ikona-professionals-customer`. Version `ikona-professionals-13` removes the extension from the released development app. Scopes were unchanged. After that release the embedded queue still showed the pending application for `hello@ikonahair.com`, and the customer page no longer showed the block. No customer was modified.
