# Design system

The visual direction is a quiet luxury editorial, not a dashboard. Shopping pages sit on ivory. Campaign sections use burgundy. Borders are stone. Shadows and motion stay out unless a later phase has a specific need.

Provisional tokens, in `app/assets/css/main.css`:

| Token | Hex | Use |
| --- | --- | --- |
| Burgundy | `#400D18` | Primary actions and wordmark |
| Deep burgundy | `#28080E` | Announcement bar |
| Champagne | `#E3C99B` | Accent on burgundy only |
| Ivory | `#FAF7F2` | Page background |
| Stone | `#EBE1D5` | Alternate sections |
| Line | `#D9CFC3` | Hairline borders |
| Espresso | `#241D1C` | Body text |
| Muted | `#726762` | Secondary text |

Contrast checked on 28 November 2026: espresso on ivory 15.50:1, muted on ivory 5.13:1, champagne on burgundy 10.16:1, champagne on ivory 1.50:1. Champagne must not be used for text on ivory.

Headings use the serif token, currently Iowan Old Style and Palatino. Body text uses the sans token, currently Avenir Next. Montserrat and Cormorant Garamond are the open-licence candidates if the supplied brand fonts do not replace them. Do not load fonts from a third-party host.

The Phase 1 shell shows the draft headline and two in-page calls to action. It does not link to unpublished routes. Touch targets are at least 44px. Focus is visible. The mobile navigation is a button with `aria-expanded`.

Company details, photography, and the final logo are not approved. Do not invent them.
