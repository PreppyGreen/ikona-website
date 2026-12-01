# Professional application

Phase 4D is implemented and remains open until visual and functional acceptance. It does not approve an application, grant eligibility, or change a price.

## Metafield

The application is one JSON metafield on the Shopify customer. An absent metafield means the customer has not applied.

| Field | Value |
| --- | --- |
| Namespace | `ikona` |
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

Staff can read the value in Shopify admin. The Storefront API cannot read it. The customer can read it and cannot write it, so a customer token cannot change the status or eligibility.

Creating the definition and writing the value need the Admin `write_customers` scope. A read-only check of the IKONA Development store on 1 December 2026 found that scope absent and found no `ikona.professional_application` definition. The check changed nothing. `npm run shopify:application:plan` remains read-only.

No company, company contact, ordering location, or role is created. `professionalEligibility` is unchanged. No confirmation email is sent, and no review timeframe is promised.

## Routes

`/professionals` is public. `/professionals/apply` and `/api/account/professional-application` require the existing customer session and are `private, no-store`. A guest is sent to the existing sign-in and returned to `/professionals/apply`. `/professionals/review` is a development fixture. It is not available in production and it is not linked from the site.

The submission checks the site origin, validates the body on the server, and limits new submissions to five in ten minutes for each customer on that server process. Separate Lambda instances do not share that limit. Application values are not written to logs, analytics, or a shared cache. A failed read or write returns unavailable and does not show a decision.
