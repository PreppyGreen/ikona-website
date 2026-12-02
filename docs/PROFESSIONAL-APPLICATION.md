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

Phase 4E.2 adds `/admin/professionals` for staff. It is not the storefront. The refinements are implemented, and live Shopify Admin acceptance is outstanding. The public framing rules are unchanged except on that document, which may be framed by `https://admin.shopify.com`. Staff routes require a Shopify Admin session token and are `private, no-store`. A customer session is not accepted.

The queue cannot list every application yet. On 2 December 2026 the Admin `customers` query ignored metafield filters, so the desk does not scan customers. The proposed index is an app-owned metaobject, `$app:professional_review`, with admin access `MERCHANT_READ`, storefront access `NONE`, and customer-account access `NONE`. Its status, name, business, email, and submission time are the filterable fields. Internal notes and the audit history stay on that record. The customer-friendly decision reason is a separate field and is not copied to the customer in this milestone. `npm run shopify:review:plan` reads whether the definition exists and does not create it. No existing customer is backfilled.

Until that index exists, a staff member opens one customer by Shopify customer number. A missing review record stays visible, and a missing index is not shown as zero. Decision actions are shown and disabled. Internal notes and the verified address stay read-only. The storefront currently treats one company location as professional access and does not read the application status. That discrepancy must be closed, with one shared rule for product pricing, basket identity, and checkout preparation, before Phase 4E.3 can enable a decision. The rule fails closed when eligibility cannot be confirmed.

The development app is named IKONA Professionals. `shopify.app.toml` and `extensions/ikona-professionals-customer/` are the development-store configuration. On 2 December 2026 version ikona-website-7 was released to the development store. The queue and the pending application were read inside Shopify Admin. The customer-details block is in that version and was not shown on the customer page. No customer was modified.
