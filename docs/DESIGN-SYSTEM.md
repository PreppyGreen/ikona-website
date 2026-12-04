# IKONA design system

Phase 2A defines the visual language and the shared components. Phase 2B is complete. It freezes the homepage and the shared header and footer at the layout approved at 320, 390, 768 and 1440 pixels. The shop entrance and collection pages are frozen at the Phase 3A approval. `docs/design/review/phase-3a-final/` is their visual baseline. Product pages are complete in Phase 3B. The basket page, basket drawer, and responsive header are complete and frozen in Phase 3C. `docs/design/review/phase-3c-refinement/` and `docs/design/review/phase-3c-acceptance/` are their visual baseline. The accepted journal is in the production build. The customer account is complete in Phase 4B. `docs/design/review/phase-4b/` is its frozen visual baseline. Do not change that account layout without a new approval.

The storefront should feel like a luxury beauty brand with a professional heritage: photography-led, generous, and confident. It should not feel like a wholesale catalogue or a generic Shopify theme. Retail shopping comes first. Salon and stylist access is a distinct route, not a second shop.

Tokens live in `app/assets/css/main.css`. Shared components live in `app/components/ui`. The development showcase is `/dev/design-system`. It is rendered only while the Nuxt development server is running, it sends `noindex, nofollow`, and an unknown-route cache decision keeps it `private, no-store`. A production build returns 404.

Shopify remains authoritative for products, prices, inventory, baskets, customers, orders, and checkout. This document does not change that integration.

## Brand principles

- Sophisticated, timeless, and confident.
- Premium rather than overtly commercial.
- Photography carries the story. Interface chrome stays quiet.
- Whitespace is generous, but the path to a shopping action stays short.
- Burgundy and champagne identify the brand. Ivory carries shopping, account, basket, and reading.
- The consumer journey is the default. Professional access is clear and separate.
- Desktop, tablet, and mobile share one system. Mobile is a primary shopping experience.
- The homepage hero is the only long uppercase line: “WHERE HAIR BECOMES ICONIC.” On desktop it breaks after “HAIR”. Supporting headings and functional content stay in sentence case.
- Uppercase is also used for short navigation labels, eyebrows, and the announcement. It is not for paragraphs.
- No gold gradients, heavy shadows, or decorative motion.

## Do and don't

Do:

- Use a token or an existing component before adding a style.
- Put shopping content on ivory and brand storytelling on burgundy.
- Pass Shopify prices into `IkonaPrice`. Show the words “Professional pricing” and “Retail” when both amounts are supplied.
- Keep touch targets at least 44 by 44 pixels.
- Keep a visible focus outline, offset from the control.
- Give every form field a visible label and an error in text, not colour alone.
- Use `BrandLogo` and the outlined files in `public/brand`.

Don't:

- Set champagne text on ivory or white. That pair is 1.50:1.
- Calculate a professional price, a percentage, or VAT in the page.
- Put a professional price in public, cacheable HTML.
- Request a font from a third-party host. Montserrat and Cormorant Garamond are already self-hosted.
- Recreate the logo with typed letters, or use the favicon in its place.
- Link to a shop, journal, account, or basket route that has not been published.
- Invent photography, reviews, delivery promises, sourcing claims, or performance claims.
- Treat a generated concept or a development catalogue image as approved commercial photography.
- Build a replacement checkout.

## Colour

Checked on 29 November 2026 against WCAG 2.2 AA. Normal text needs 4.5:1. Large text and user-interface boundaries need 3:1. The focus outline is 2 pixels, offset by 3 pixels, so it is judged against the surface behind the control.

### Brand palette

| Token | Name | Hex | Utility |
| --- | --- | --- | --- |
| `--color-burgundy` | IKONA Burgundy | `#400D18` | `bg-burgundy`, `text-burgundy` |
| `--color-burgundy-deep` | Deep Burgundy | `#28080E` | `bg-burgundy-deep` |
| `--color-champagne` | Champagne | `#E3C99B` | `bg-champagne`, `text-champagne` |
| `--color-champagne-hover` | Champagne hover | `#f2dfbb` | `bg-champagne-hover` |
| `--color-ivory` | Warm Ivory | `#FAF7F2` | `bg-ivory` |
| `--color-hero-ivory` | Hero ivory | `#F5EBDD` | Hero heading only |
| `--color-stone` | Warm Stone | `#EBE1D5` | `bg-stone` |
| `--color-line` | Soft Stone | `#D9CFC3` | `border-line` |
| `--color-espresso` | Warm Black | `#241D1C` | `text-espresso` |
| `--color-muted` | Muted Taupe | `#726762` | `text-muted` |
| `--color-ink-soft` | Secondary text | `#675C54` | `text-ink-soft` |
| `--color-white` | White | `#FFFFFF` | `bg-white` |

`--color-ink-soft` is the secondary text colour that passes on both ivory and stone. The original muted taupe passes on ivory at 5.13:1 and fails on stone at 4.24:1, so it is reserved for ivory-only captions.

`--color-hero-ivory` is only for the homepage hero words “WHERE HAIR BECOMES”. It does not replace `--color-ivory`. “ICONIC.” uses the existing champagne token `#E3C99B`. Do not change that token for the hero.

### Semantic tokens

| Token | Maps to | Use |
| --- | --- | --- |
| `--color-canvas` | Ivory | Page, shopping, account, basket, journal reading |
| `--color-canvas-alt` | Stone | Alternate sections and empty media frames |
| `--color-ink` | Espresso | Primary text and headings on ivory or stone |
| `--color-brand` | Burgundy | Brand sections, primary action on ivory |
| `--color-brand-dark` | Deep burgundy | Announcement bar, burgundy hover |
| `--color-accent` | Champagne | Text and buttons on burgundy only |
| `--color-focus` | Burgundy | Focus outline on ivory or stone |
| `--color-focus-on-brand` | Champagne | Focus outline for controls sitting on burgundy |
| `--color-success` | `#1B4332` | Success text |
| `--color-warning` | `#6A4B16` | Warning text |
| `--color-error` | `#7A231C` | Error text and invalid field borders |

### Approved pairs

| Pair | Ratio | Use |
| --- | --- | --- |
| Espresso on ivory | 15.50:1 | Body and headings |
| Espresso on stone | 12.83:1 | Text in alternate sections |
| Espresso on champagne | 10.33:1 | Text on a champagne control |
| Secondary text on ivory | 6.07:1 | Captions and hints |
| Secondary text on stone | 5.03:1 | Footer and card summaries |
| Muted taupe on ivory | 5.13:1 | Ivory-only secondary text, including a disabled label |
| Burgundy on ivory | 15.25:1 | Primary button text is the reverse: ivory on burgundy, also 15.25:1 |
| Burgundy on champagne | 10.16:1 | Champagne button label uses deep burgundy, 11.57:1 on champagne |
| Ivory on burgundy | 15.25:1 | Brand-section body |
| Hero ivory on burgundy | 13.82:1 | “WHERE HAIR BECOMES” only |
| Ivory on deep burgundy | 17.37:1 | Text on the announcement bar |
| Champagne on burgundy | 10.16:1 | Logo, eyebrows, and announcement text |
| Champagne on deep burgundy | 11.57:1 | Announcement text |
| Success on ivory / stone | 10.37:1 / 8.58:1 | Stock and success messages |
| Warning on ivory / stone | 7.47:1 / 6.18:1 | Warnings |
| Error on ivory / stone | 9.43:1 / 7.80:1 | Errors |
| Muted taupe as a border on ivory / stone | 5.13:1 / 4.24:1 | Input and swatch boundaries |

### Forbidden or limited pairs

| Pair | Ratio | Rule |
| --- | --- | --- |
| Champagne on ivory | 1.50:1 | Never use for text, icons, or a focus outline |
| Champagne on stone | 1.24:1 | Never use for text |
| Soft stone on ivory | 1.44:1 | Divider only. Never the only boundary of an input |
| Muted taupe on stone | 4.24:1 | Fails normal text. Use secondary text instead |

The interface is light. `color-scheme: light` stops the browser from substituting dark form controls. A dark theme is not part of this system.

### Where each colour is used

- Page background: ivory. Alternate bands: stone.
- Header: deep burgundy announcement, burgundy bar, champagne logo. This is the frozen Phase 2B header.
- Footer: stone background, burgundy brand mark and headings, espresso navigation, secondary text for the company identity.
- Primary action on ivory: burgundy fill, ivory label. Hover: deep burgundy.
- Primary action on burgundy: champagne fill, deep burgundy label. Hover: `#f2dfbb`.
- Secondary action on ivory: espresso outline, transparent fill. Hover: stone fill.
- Secondary action on burgundy: ivory outline and ivory label.
- Text links: burgundy, with an arrow, underline on hover.
- Borders and dividers: soft stone. Interactive boundaries: muted taupe.
- Selected option: 2 pixel burgundy border.
- Focus on ivory or stone: burgundy outline. Focus for a control placed on burgundy: champagne outline.
- Disabled: ivory fill, muted taupe label, soft stone border. Disabled text is exempt from the contrast minimum; this pair still passes on ivory.
- Success, warning, and error: the functional text colours above, always with the words Success, Warning, or Error.
- Stock: in stock uses success, low stock uses warning, out of stock uses error. The words carry the state.
- Professional indicator: espresso text, “Professional pricing”. It is not a gold badge.

## Typography

Functional text uses self-hosted Montserrat, SIL Open Font License 1.1, files `app/assets/fonts/montserrat-latin-200.woff2`, `montserrat-latin-300.woff2`, `montserrat-latin-300-italic.woff2`, `montserrat-latin-400.woff2`, and `montserrat-latin-500.woff2`. The licence is beside them. Only Latin. Weights 200, 400, and 500 have no italic. Weight 200 is the editorial introduction. Weight 300 and its genuine italic are for the homepage hero. `@font-face` is in `app/assets/css/main.css`. The browser requests those files from this site. It does not call a font host. If a file is unavailable, the stack falls back to Avenir Next, then Segoe UI.

Editorial headings use self-hosted Cormorant Garamond, also SIL Open Font License 1.1, files `app/assets/fonts/cormorant-garamond-latin-400.woff2`, `cormorant-garamond-latin-500.woff2`, and `cormorant-garamond-latin-500-italic.woff2`. The licence is `app/assets/fonts/CormorantGaramond-OFL.txt`. Only Latin. Roman weights are 400 and 500. The italic is weight 500. Current introductions use Montserrat instead. The homepage hero does not use Cormorant Garamond. If a file is unavailable, the stack falls back to Iowan Old Style, then Palatino, Palatino Linotype, and Georgia.

The content-security policy allows fonts from `'self'` only.

Montserrat 200 is the editorial introduction. Montserrat 300 is the homepage hero and its supporting description. Montserrat 300 italic is the word “ICONIC.” in that hero. Montserrat 400 is body, small text, prices, form labels, captions, and the line “Exceptional hair. Effortless confidence.” Montserrat 500 is navigation, eyebrows, and buttons. Cormorant Garamond 500 is display, H1 to H4, and product titles. No heavier weight is loaded.

The brand files use `font-display: swap`. Adjusted fallback faces keep the line length stable if a file arrives after the first paint, and the page is not hidden while fonts load. Montserrat 300, Montserrat 300 italic, Montserrat 400, Montserrat 500, and Cormorant Garamond 500 are preloaded from the first HTML response. The same document keeps those files for later pages, so client-side navigation does not request them again.

The homepage hero uses `.ikona-hero`: Montserrat Light 300, uppercase, with 0.06em tracking and a line height of 1.05. “WHERE HAIR BECOMES” is hero ivory `#F5EBDD`. “ICONIC.” is `.ikona-hero-accent`: the same size and line height, in genuine Montserrat Light Italic 300, coloured with the champagne token. The supporting description uses `.ikona-hero-intro`: Montserrat Light 300, in the ordinary ivory token. Below 64rem it is 1.0625rem with a line height of 1.5. From 64rem it is 1.25rem with a line height of 1.6. These colours stay on the hero. Each phrase is a `.ikona-hero-line`. From 64rem those lines are blocks and the accent stays on the second line, so the desktop heading is:

WHERE HAIR
BECOMES ICONIC.

Below 48rem each line is a block and the accent starts its own line, so the heading is:

WHERE HAIR
BECOMES
ICONIC.

On the homepage, below 64rem, the size is `clamp(1.875rem, 100cqi / 8.2, 2.5rem)`. That keeps “WHERE HAIR” on one line at 320 pixels. From 48rem to 64rem the heading stays on two lines at 2.5rem. `.ikona-hero-mobile` shows the three-line heading on a wide screen. The 4rem size is the ceiling. The text column is slightly wider than the portrait, and from 64rem the heading is limited through `100cqi / 10.4`, so “BECOMES ICONIC.” stays on one line and does not cross the portrait. The line height stays 1.05. Every other heading stays in sentence case and in Cormorant Garamond.

The logo is not a text style. Do not redraw it with Montserrat or Cormorant Garamond, and do not use `public/favicon.svg` as the logo. The wordmarks are outlined from the landing-page brand mark, so the storefront does not request Playfair Display. IKONA uses Playfair Display 500 with 0.2em tracking. HAIR uses Montserrat 400 at one third of that size, with 0.62em tracking. The two lines share one centre, which is how the landing page balances the tracking. The outlines are the letterforms from those files. They are not a new drawing, and they are not traced from a mockup.

`BrandLogo` chooses the file. The compact wordmark is IKONA alone, for the header row. The stacked lockup is IKONA over HAIR, for the footer and for brand specimens.

| File | Colour | Ground |
| --- | --- | --- |
| `public/brand/ikona-wordmark-compact-champagne.svg` | `#E8C28F` | Burgundy header |
| `public/brand/ikona-wordmark-compact-burgundy.svg` | `#400D18` | Ivory or stone |
| `public/brand/ikona-wordmark-stacked-champagne.svg` | `#E8C28F` | Burgundy |
| `public/brand/ikona-wordmark-stacked-burgundy.svg` | `#400D18` | Stone footer |

`#E8C28F` is the landing-page brand-mark colour. It is not the interface champagne token `#E3C99B`. On burgundy it measures 9.73:1. Do not put a champagne wordmark on ivory or stone.

| Style | Face | Mobile | Desktop | Line height | Tracking |
| --- | --- | --- | --- | --- | --- |
| Homepage hero | Montserrat 300, uppercase | clamp(1.875rem, 100cqi / 8.2, 2.5rem) | 4rem | 1.05 | 0.06em |
| Hero accent “ICONIC.” | Montserrat 300 italic | same as the hero | 4rem | 1.05 | 0.06em |
| Hero description | Montserrat 300 | 1.0625rem | 1.25rem | 1.5, then 1.6 | 0 |
| Display | Cormorant Garamond 500 | 2.5rem | 4rem | 1.1, then 1.05 | −0.02em |
| H1 | Cormorant Garamond 500 | 2.25rem | 3rem | 1.15, then 1.1 | −0.02em |
| H2 | Cormorant Garamond 500 | 1.75rem | 2.25rem | 1.2, then 1.15 | −0.02em |
| H3 | Cormorant Garamond 500 | 1.5rem | 1.75rem | 1.25 | −0.02em |
| H4 | Cormorant Garamond 500 | 1.25rem | 1.5rem | 1.3 | −0.02em |
| H5 | Montserrat | 1.125rem | 1.125rem | 1.4 | 0 |
| H6 | Montserrat | 1rem | 1rem | 1.75 | 0 |
| Editorial introduction | Montserrat 200 | 1.25rem | 1.25rem | 1.6 | 0 |
| Difference supporting line | Montserrat 400 | 1.25rem | 1.25rem | 1.6 | 0 |
| Body | Montserrat | 1rem | 1rem | 1.75 | 0 |
| Small | Montserrat | 0.875rem | 0.875rem | 1.45 | 0 |
| Eyebrow | Montserrat 500 | 0.75rem | 0.8125rem | 1.35 | 0.08em, uppercase |
| Navigation | Montserrat 500 | 0.875rem | 0.75rem | 1.45 | 0.06em, uppercase |
| Button | Montserrat 500 | 0.875rem | 0.875rem | 1.25rem | 0.04em, sentence case |
| Product title | Cormorant Garamond 500 | 1.25rem | 1.5rem | 1.3 | −0.02em |
| Price | Montserrat | 1rem | 1rem | 1.5 | tabular numbers |
| Form label | Montserrat | 0.875rem | 0.875rem | 1.45 | 0 |
| Caption | Montserrat | 0.75rem | 0.75rem | 1.5 | 0 |

Classes: `ikona-hero`, `ikona-hero-line`, `ikona-hero-accent`, `ikona-hero-intro`, `ikona-hero-mobile`, `ikona-display`, `ikona-h1` through `ikona-h6`, `ikona-intro`, `ikona-body`, `ikona-small`, `ikona-eyebrow`, `ikona-nav`, `ikona-nav-professional`, `ikona-price`, `ikona-label`, and `ikona-caption`. Desktop sizes change at 64rem. Body, navigation, buttons, prices, labels, and captions use Montserrat. Editorial headings stay in Cormorant Garamond.

An eyebrow is written with normal spaces between words, for example “Our philosophy”. `.ikona-eyebrow` turns it into capitals and applies 0.08em letter spacing. Do not insert spaces between the letters. The size is 12px below 64rem and 13px from 64rem.

The homepage uses these classes. Do not add a parallel type style in a page.

## Layout and spacing

The spacing foundation is 4 pixels, set with `--spacing: 0.25rem`. Use the Tailwind spacing scale. Do not invent an in-between value.

| Decision | Value |
| --- | --- |
| Content width | 90rem, 1440 pixels, class `ikona-container` |
| Reading width | 47.5rem, 760 pixels, class `ikona-reading` |
| Mobile gutter | 1.25rem, within 16–24 pixels |
| Tablet gutter | 2rem at 48rem |
| Desktop gutter | 3.5rem at 64rem, within 48–64 pixels |
| Mobile | Below 48rem. Four flexible columns. |
| Tablet | 48rem to 63.99rem. Eight flexible columns. |
| Desktop | 64rem and above. Twelve flexible columns. |
| Section padding | 4rem mobile, 6rem desktop |
| Component gap | 1rem within a control, 1.5rem between related controls, 2.5rem between groups |
| Full-bleed photography | Edge to edge, outside `ikona-container` |

Breakpoints match the existing shell: 48rem tablet, 64rem desktop. The container, not the viewport, stops at 1440 pixels.

Editorial pages keep an article body inside the reading width. The length guide, colour guide, hair care guide, extension methods guide, shade match, and our story follow the journal landing and professionals pages: the header, introduction, and date use the content width. A guide then places its contents on the left and the page on the right, with a short gap between the date and that content. The length guide instead places its hero on the left and Discover your length on the right. Choosing your length follows underneath as a full-width stone band. That hero is the supplied photograph of the 20, 22 and 24 inch lengths, shown at its own proportion. Discover your extension method, at the end of the extension methods guide, is a full-width burgundy band with the copy on the content inset. The body text keeps the reading measure. A journal article keeps the body in the 47.5rem reading column. Choosing a method and Finding your shade follow the guide pages: the header, introduction, date, and hero use the content width, and the body keeps the reading measure from that same left edge. Contact, and delivery and returns, use the customer-care layout rather than the article template. Product grids may use the full content width. A photograph may bleed, but the heading and the shopping action return to the container. The shop closing band runs the full width of the page, and its copy returns to that inset. The our story hero is the supplied 16:9 portrait of long wavy brown hair and a champagne silk drape. The opening quote, “We believe hair is an expression of individuality.”, is a full-width burgundy band with champagne type.

Do not stretch a desktop composition into one mobile screen. Stack sections in the same order and give each section its own vertical space.

Safe areas use `env(safe-area-inset-bottom)` on the sticky action and the mobile drawer.

## Components

Components are presentational. They accept Shopify values. They do not fetch the catalogue, create a basket, or submit an application.

### Navigation

`SiteHeader` and `SiteFooter` are the shared chrome on every page that uses the default layout. The header is sticky, so the menu button stays available after “Skip to content” and when the announcement wraps on a phone. Shop, Shade Match, Journal, and Our Story link to those pages while development editorial is open, and to the matching homepage section otherwise. Professional access links to `/professionals`. None of these controls link to an unpublished route. Search explains that it is not published. The account icon opens `/account` when a session is open and is named “My account”. When no session is open it starts the existing customer sign-in and is named “Sign in”. Sign out stays inside the account area. The basket icon opens the basket drawer.

- Announcement: deep burgundy, centred champagne eyebrow, one short line. No delivery or promotion claim until the copy is approved.
- Desktop header: burgundy bar. The compact champagne IKONA wordmark is at the left and links home. Consumer labels follow, in order: Shop, Shade Match, Journal, Our Story. They use `.ikona-nav`: Montserrat 500, uppercase, 0.75rem from 64rem, with 0.06em tracking. Professional access follows those labels. It uses `.ikona-nav-professional`: the same type, with a champagne outline, and it is not mixed into the consumer labels. Search, account, and basket are 44 pixel icon buttons after the labels. The icon box is 1.875rem, so the drawn mark reads at about 18–20 pixels. The button stays 44 pixels. Basket shows a quantity only when the session has a count from Shopify, and the accessible name includes that quantity when it is shown.
- Link interaction: champagne text stays the resting colour. On a device that can hover, the text brightens to `#FFF1D8` and a 1 pixel champagne line draws from left to right, about 5 pixels below the lettering. The line does not change the 44 pixel target. The link for the current homepage section keeps that line. Keyboard focus uses the champagne outline, 2 pixels with a 3 pixel offset.
- Professional access interaction: resting state is a transparent fill, a champagne border, and champagne text, with square corners. On hover the fill becomes champagne and the text becomes burgundy. The border width and the control size stay the same.
- Header icon interaction: the icon changes from champagne to ivory on hover. It does not scale, gain a shadow, or gain a background. Focus remains the champagne outline.
- Shop disclosure: a panel listing published collections only. Genius Wefts, Nanos, and Invisi Tapes are the intended entries once those routes exist.
- Mobile header: the same burgundy bar, compressed. Search, account, and basket stay in the bar as 44 pixel icon buttons, in that order, so they do not depend on opening the menu. The same 1.875rem icon size applies. Beside them, a 44 pixel button shows a menu icon, or a close icon while the menu is open. It exposes `aria-expanded`. The accessible names are “Open menu” and “Close menu”. Footer social icons stay 22 pixels, and the philosophy drawings stay 44 pixels. Those sizes are not the header utility size.
- Mobile navigation: full screen, burgundy, the same consumer order, then Account as a text item, then the outlined Professional access control. It does not repeat the search, account, or basket icons. Labels stay at 0.875rem. The text item reads “My account” when a session is open and “Sign in” when it is not. The menu does not contain Sign out. Escape closes the menu. Focus returns to the button. Focus on the burgundy header is champagne.
- Search, account, and basket: `IkonaIcon` inside an icon button. The accessible names are “Search”, “My account” or “Sign in”, and “Basket”. The header does not contain Sign out. When the basket holds packs, the name includes the pack count and the numeral sits beside the icon, including at 320 pixels. It does not cover the icon. On burgundy the button uses `.ikona-button-icon-brand`, so the icon is champagne and turns ivory on hover. Search stays unpublished. The account control uses the same icon and does not change the header layout. The basket icon opens the basket drawer.
- Account: “My account” opens the account dashboard for a signed-in retail customer, and “Sign in” starts sign-in. Professional eligibility is not shown in the header. Sign out is a text button in the account area.
- Breadcrumbs: small text, espresso, separators are decorative.
- Footer: stone `#EBE1D5`, inside the shared content width. From 64rem it is four columns. The first is the stacked burgundy wordmark at about 170 pixels, the strapline “Where hair becomes iconic.”, then Instagram, Facebook, and TikTok. The profile URLs live in `shared/brand/social.ts`. The accessible names are “Follow IKONA on Instagram”, “Follow IKONA on Facebook”, and “Follow IKONA on TikTok”. Each opens in a new tab. The other columns are Shop, Customer care, and Discover IKONA. Apply for professional access opens `/professionals/apply`. A published homepage section is a link. A destination without a published page is a button that says the page is not published. It does not link to a missing route. Below 64rem the brand and social links stay open, and Shop, Customer care, and Discover IKONA are disclosures. A fine divider then separates the navigation from the legal block. Privacy policy, Terms & conditions, and Cookie policy are centred in one row, with an even gap, and wrap on a narrower screen. They are Montserrat 400 at 13 pixels and burgundy. Hover underlines them in burgundy. They remain buttons while those pages are unpublished. The company identity is one centred line: “IKONA Hair Limited · Registered in England and Wales · Company No. 17571770”. The copyright is the last centred line and uses the current year. That line and the copyright are Montserrat 400 at 12 pixels in the secondary text colour. Muted taupe fails on stone, so the footer uses `--color-ink-soft`. The company number is not a link. The VAT registration number stays omitted while `company.vatNumber` is null. The registered office address is not shown. The footer does not collect an email address. The homepage newsletter section stays separate. Navigation and legal copy use Montserrat. Links underline on hover. Social icons are burgundy, 22 pixels, inside a 44 pixel circle with a transparent background. On hover the circle fills burgundy and the icon turns champagne. The change takes 180 milliseconds. The icon does not move or scale. Hover applies only where the pointer can hover. Keyboard focus uses the burgundy outline. Reduced motion removes the transition. Footer text links still use the 220 millisecond interaction tokens.
- Professional access: the outlined header control opens `/professionals`. It is current on that page and on the application route. It stays separate from the consumer labels.

### Buttons and links

`IkonaButton` variants:

| Variant | Surface | Rest | Hover | Focus | Disabled |
| --- | --- | --- | --- | --- | --- |
| `burgundy` | Ivory | Burgundy / ivory | Deep burgundy | Burgundy outline on the ivory around it | Ivory / muted |
| `champagne` | Burgundy | Champagne / deep burgundy | `#f2dfbb` | Champagne outline on the burgundy around it | Ivory / muted |
| `outline` | Ivory | Espresso border | Stone fill | Burgundy outline | Ivory / muted |
| `inverse` | Burgundy | Ivory border and label | Deep burgundy fill | Champagne outline | Ivory / muted |
| `text` | Any light surface | Espresso, no fill | No decoration beyond the focus outline | Burgundy outline | Ivory / muted |
| `icon` | Ivory | 44 pixel square | Stone fill | Burgundy outline | Ivory / muted |

`fullWidth` makes the action 100 percent wide. Use it for the mobile primary action. `loading` sets `aria-busy` and a visually hidden “Loading”, and disables the control. `IkonaTextLink` is a burgundy link with a decorative arrow.

Button transitions run for 150 milliseconds only when the user has not requested reduced motion. Header links, Professional access, and header icons transition for 220 milliseconds with `ease`. Reduced motion removes those header transitions. Hover styles apply only for a fine pointer that can hover. Touch targets stay 44 pixels.

### Ecommerce

- `IkonaProductCard`: 4:5 media frame, product title, optional summary, pack weight, price slot, and an action. The frame says “Photograph to be supplied” until an approved asset exists. The shop and collection cards link to a product route only when that route is published.
- `IkonaPrice`: formats a `1234.56` string as GBP. Any other string becomes “Price unavailable”. `professional` shows the eyebrow “Professional pricing”. `retailAmount` shows “Retail” and the formatted reference. The component never derives one amount from the other.
- `IkonaStock`: “In stock”, “Low stock”, or “Out of stock”. The parent decides the state from Shopify inventory.
- `IkonaShadeSelector`: radio group, 44 pixel swatch, shade name and code. The swatch crops the shade photograph. It is not a CSS colour. The code stays on the selector. The homepage gallery does not show it.
- `IkonaLengthSelector`: the same radio pattern without a swatch. Catalogue lengths are 20, 22, and 24 inch.
- Pack weight is text, not a control. Genius Weft is 85 g. Nanos and Invisi Tapes are 50 g. Those figures come from the catalogue configuration.
- `IkonaQuantity`: decrease, numeric field, increase. Minimum 1. Both buttons are named for assistive technology.
- `IkonaBasketLine`: title, shade, length, quantity, and a formatted amount. The thumbnail is an empty stone frame until photography exists.
- `IkonaSummary`: label and value rows supplied by the parent. It does not add them up. Delivery copy is “Shown by Shopify at checkout” until Shopify returns a delivery amount.
- Checkout action: a burgundy button. It must open Shopify hosted checkout only after the existing basket flow has returned a checkout URL. The showcase button does not.
- Related products use the same card. They appear after the primary action, not above it.
- `IkonaEmpty`: a quiet bordered panel for an empty basket or an empty list.
- Sticky add to basket: `ikona-sticky-action`, used on a tall product column. One primary button. It respects the safe area.

### Editorial

- Hero: burgundy, display heading, one introduction inside the reading width, champagne primary action, inverse secondary action. Photography can occupy the other half on desktop and a 4:5 art-directed frame on mobile.
- Split section: image and text, 50/50 from 64rem, stacked below that. Text keeps the reading width.
- `IkonaSectionHeading`: eyebrow, heading, and introduction. The heading level is chosen for the page outline.
- Journal card: 3:2 image, eyebrow, serif title, caption. The homepage may show a proposed title. It does not link until an article exists.
- Featured article: larger 3:2 or 16:9 image and an introduction.
- Article type uses the reading width, H1 once, then H2 and H3. Pull quotes use the serif introduction style and quotation marks, not a gold rule.
- A product recommendation inside an article uses `IkonaProductCard` and a Shopify price. It is not a second basket.
- Newsletter: email field and a burgundy button. Submission stays with the existing signup service. This site must not write a new newsletter record.

### Forms and account

- `IkonaField`: text, email, telephone, select, and file. Visible label, hint, and error. The error uses the error colour and `aria-invalid`.
- `IkonaChoice`: checkbox or radio, with the whole row at least 44 pixels tall.
- File upload uses the native file input. It does not upload from the showcase.
- `IkonaNotice`: success, warning, error, or information. The tone word is in the text. Errors use `role="alert"`. The others use `role="status"`.
- Account panels: ivory, soft-stone border, one heading, then profile, orders, and addresses. Empty values say that Shopify returned none.
- Professional application: name, read-only account email, business or salon name, professional type, business postcode, extension methods, an optional Instagram profile or website, and a required declaration. No evidence file is collected. The form is `/professionals/apply`.
- `IkonaEligibility`: “Professional pricing” or “Retail”. It displays a decision the server already made.

### Feedback

- `IkonaSkeleton`: stone block, hidden from assistive technology. The parent sets `aria-busy` and a text alternative. No shimmer, because a moving gradient is decorative.
- Empty states use `IkonaEmpty`.
- Inline notices use `IkonaNotice`.
- `IkonaToast`: one status message at the bottom, with Dismiss. It does not stack.
- Dialogs and drawers use `IkonaDialog`. `showModal()` supplies the focus trap. `centre` is a dialog. `end` is a full-height drawer. Escape and Close return focus.
- `IkonaAccordion` uses `details` and `summary`, so it works without script.

## Photography

The direction is luxury beauty rather than catalogue clip art:

- Portraits with natural hair movement.
- Texture detail.
- Shade-specific product photographs.
- Clean product photographs on burgundy satin or a warm neutral ground.
- Packaging only when the approved pack exists.
- Salon interiors that feel residential and calm, not commercial back-of-house.

| Placement | Ratio | Behaviour |
| --- | --- | --- |
| Desktop hero | 3:2, full bleed | One art-directed crop |
| Mobile hero | 4:5 | A separate crop, not a centred slice of the desktop file |
| Collection and product card | 4:5 | Cover, with the hair or product kept in the upper two thirds |
| Product gallery | 4:5 | The first frame is the product. Later frames can be texture or worn hair |
| Shade gallery | 3:4 below 64rem, 2:3 from 64rem | Six across from 64rem, three from 24rem, two below that. Cover, square corners, no shadow or shade code |
| Shade swatch | 1:1, 44 pixels | The same photograph, cropped. Never a CSS approximation presented as the shade |
| Journal card | 3:2 | The subject stays inside the centre 80 percent |
| Editorial split | 4:5 | Stacks above the copy on mobile |

Every image has width, height, and alternative text that describes the picture. Decorative frames use an empty alternative. The hero image is prioritised. Other images lazy-load. Reserve the ratio so the page does not jump.

`config/catalogue/imagery` contains development images used to provision the development store. They are not approved commercial photography. Homepage campaign frames live in `config/homepage/imagery` and are listed in `config/homepage/imagery.json`. That manifest is provisional. It is not read by the Shopify imagery upload. Generated frames are development photography, not approved commercial assets.

### Shade photography

The current photographs are six rectangular crops from `config/shades/source/shade-spectrum.jpg`. Each crop is edge to edge hair. The burgundy ground, the rounded panel and the printed name stay out of the file. The page renders the shade name in HTML, so the same file can be used in the gallery, a product selector, a filter or a colour guide. Names, codes, handles and display order come from `config/catalogue/shades.json`. `config/shades/imagery.json` only maps each `shade-00N` handle to files. It does not repeat the shade name or any product data.

Masters in `config/shades/masters` are the unscaled 128 by 317 extracts. The supplied sheet is 1024 by 512, so that is the available detail. Website files are WebP in `public/images/shades`: the native extract, and the same crop resampled to 384 by 951 for display, for example `espresso-001.webp`. `IkonaShadeImage` serves them with `srcset` and keeps the file’s own width and height. The homepage gallery crops the display frame with `object-fit: cover`: 3:4 below 64rem and 2:3 from 64rem. Corners stay square. The gap is 0.75rem, and 1rem from 64rem. Replacing a file at the same path replaces it in the gallery, the selector, and any later filter or preview that uses the handle.

These photographs are provisional. The gallery keeps a visible notice that they are not a commercial colour reference. They are not uploaded to Shopify. Supplier photography replaces the files. It does not require a new component or layout.

## Page patterns

### Homepage

Order: announcement and navigation, burgundy hero with “WHERE HAIR BECOMES ICONIC.”, the three collection cards, shade matching, The IKONA difference, the professional network, journal previews, the newsletter, and the footer.

The hero uses two development campaign frames from `config/homepage/imagery`: a 16:9 portrait from 64rem and a separate 3:4 portrait below that. The desktop frame is not cropped out of the mobile file. From 48rem to 64rem that mobile frame is displayed at a 3:2 ratio so the portrait does not fill the screen. Both sit on the burgundy field, with a short blend into `--color-burgundy`. A separate 3:2 commercial crop is still outstanding. Professional access in the hero opens `/professionals`. Alternative text identifies the frames as development photographs. The shade photographs keep that provisional wording in their alternative text.

Collection cards use lifestyle development frames. They do not show pack weight. On a phone each card is a row: a 7.5rem 4:5 photograph beside the title, the description, and a burgundy “View collection” line with an arrow. From 48rem the three cards are 4:5 columns with that same line beneath the description. `IkonaCollectionCard` accepts `href` only when that collection route exists. The whole card is then one link, and the action stays inside it. The homepage collection cards link to the published method collections. On a fine pointer that can hover, the photograph scales to 1.035, the title turns burgundy, and “View collection” underlines while its arrow moves 4 pixels. The photograph uses the 450 millisecond editorial timing. The title and arrow use the 220 millisecond interaction timing. Keyboard focus on the link is the burgundy outline, 2 pixels with a 3 pixel offset. Reduced motion removes the zoom, the arrow movement, and the transitions. The title colour can still change. The shade gallery uses the six provisional extracts, with the shade name in the page and no internal code. Names use `.ikona-shade-name`: Montserrat 400 at 0.875rem, espresso on stone, which is about 12.8:1. A long name wraps onto a second line. It does not shrink, and it does not overflow the cell. From 64rem they sit in one row of six at 2:3. From 24rem they are three columns at 3:4, which covers a 390 pixel phone and the tablet. Below 24rem, including 320 pixels, they are two columns at 3:4. Corners stay square. The gap is 0.75rem, and 1rem from 64rem. Find your shade is a burgundy button. It explains that the guide is not published. The professional section uses the salon development frame. Below 48rem the copy uses 2rem of vertical padding and the photograph is 16:9, so the section stays compact. From 48rem to 64rem the photograph uses its native 4:3 frame, so the salon chair and its base stay in view. From 64rem the photograph fills half of the 50/50 split. Below 64rem the introduction matches the hero description: Montserrat 300, 1.0625rem, line height 1.5. From 64rem it returns to the editorial introduction. The only action is Professional access. It links to `/professionals`. The homepage does not add a return-to-shopping control. The IKONA Journal introduction is “Expert advice, beauty inspiration and the art of exceptional hair.” Explore the journal sits to the right of that introduction from 48rem and beneath the cards below that. It uses the burgundy text link. It is not a link while `/journal` is unpublished. The IKONA difference is centred on ivory. Its eyebrow is Our philosophy. The section heading and the three pillar headings are burgundy. The supporting line, “Exceptional hair. Effortless confidence.”, is Montserrat 400. The pillars are Premium quality, Seamless beauty, and Professional expertise. Their icons are 44 pixel burgundy line drawings on one thin stroke: a faceted diamond, three flowing hair strands, and hairdressing scissors. The three drawings share one optical size and centre. Descriptions are Montserrat in muted taupe, which passes on ivory at 5.13:1. They do not sit in cards, and they have no border, shadow, or gradient. This section uses 2.5rem of vertical padding on mobile and 5rem from 64rem. Discover our story uses the burgundy text link: underline on hover, and a 2 pixel burgundy outline with a 3 pixel offset on keyboard focus. It explains that the Our Story page is not published, and it does not open `/about`.

Proposed sentences live in `shared/content/homepage.ts` with `homepageManifest`. They do not name Shopify, and they do not state a review, a sourcing credential, or a delivery policy. The IKONA List is centred. From 48rem the email field and the burgundy button sit on one row. The form does not submit and does not keep an address. The homepage must not link to unpublished routes.

Homepage sections use 3rem of vertical padding on mobile and 6rem from 64rem. The IKONA difference is the exception, at 2.5rem and 5rem. The approved screenshots in `docs/design/review/phase-2c/` are the visual regression references. Each of 1440, 768, 390 and 320 has a full page and viewport frames of the hero, collection, and professional sections. Do not replace those files unless a new visual change is approved.

### Shop and collection

`/shop` is an editorial entrance. Its heading is “Discover your perfect extensions”, followed by one introduction and a Shop all extensions button. Three method bands use the homepage photography. The photograph links to its collection. From 48rem the photograph and text sit side by side and alternate. Below 48rem they stack. Method and collection photographs keep a 4:5 frame, with the width capped at 27.2rem so the desktop height stays about 544 pixels. There is no product grid and no price. `/collections/hair-extensions` lists one card per product: one column below 48rem, two from 48rem, and three from 64rem. A method collection with one product uses a photograph beside the product details from 48rem, and stacks below that. Cards show the lifestyle photograph, Shopify name, short description, one “From” price line, hair-texture shade previews, a shade summary, lengths, pack weight, and a burgundy View product link. The price is the lowest available Shopify variant, or the lowest returned variant when none can be bought. Availability is a separate line. Six shade previews share one row. An unavailable shade keeps its texture and has a diagonal line, with the name and availability in the accessible label. View product links to `/products/{handle}` for the three published products. Prices are not typed into the page. Shade names and photography remain provisional. Pack weight comes from the Shopify `custom.hair_weight` metafield. A missing collection is a 404. A failed Shopify request is an error, not an empty catalogue. Breadcrumbs are small text. There is no filter bar.

### Product

This layout is complete. The homepage, header, footer, shop, and collection pages stay as approved.

From 64rem the gallery and purchase column sit side by side, about 52% and 48% excluding the gap. The purchase column stops at 32rem. Below 64rem the gallery stacks above the purchase column and its width stops at 27.2rem. The gallery frame stays 4:5. The first frame is the development lifestyle photograph. Choosing a shade updates the shade name, the swatch, and the shade thumbnail. It does not replace the lifestyle photograph. The shopper opens the shade photograph from that thumbnail. The shade frame uses the display derivative at its own pixel size, with `srcset`, and is not stretched from the swatch. Enlarge photograph opens a dialog with a top-right close icon, the current photograph centred, previous and next controls, and a count. Escape closes it. The native dialog keeps focus inside and restores it on close.

The purchase column shows the product title and the price for the selected quantity. That price is the Shopify unit amount multiplied by the quantity in pence. “£… per pack” appears only when the quantity is more than one. “Including VAT” appears only when this environment’s `NUXT_SHOPIFY_TAXES_INCLUDED` is exactly `true` and a cached Admin read of the same shop agrees that prices include VAT in GBP. The product page does not call Admin on every request. Six photographic swatches stay on one row. The selected shade has a burgundy outline and an ivory gap. An unavailable shade keeps the diagonal mark and can still be selected. One summary line states how many shades are available. Lengths are three equal buttons on one row, including at 320 pixels. The selected length is burgundy with champagne text. An unavailable length is muted, says “Sold out”, and cannot be purchased. The lifestyle hero is captioned “Style inspiration”. The shade frame is captioned with the shade name and “Shade detail”. Shade matching and the length guide open the existing unpublished-page dialog. They are not links.

Quantity is a compact stepper. Pack count and combined hair weight use the Shopify gram weight. Add to basket is full width and about 54 pixels high. An unavailable variant disables the stepper and shows a disabled “Out of stock” button. The narrow-screen bar appears only after the main button has scrolled above the viewport. It hides when that button is visible, when the footer enters the viewport, and while the photograph lightbox, mobile navigation, or basket drawer is open. It repeats the shade, length, pack count, quantity price, and the same action. It does not change the page padding. Add to basket stays on the product page and opens the basket drawer.

Accordions render only when Shopify returned information, application, or aftercare. Empty guidance stays empty. A `shade` and `length` query selects that variant, and the canonical URL stays the product path.

### Professional access

`/professionals` is the only public professional access page. The Phase 5F screenshots in `docs/design/review/phase-5f/` remain the previous baseline and are not replaced. The current review set is `docs/design/review/professionals-engagement/`.

The page is ivory. From 64rem the hero is two columns. The heading “For professionals who expect more.”, the introduction, Apply for professional access, and a discreet “Already registered? Sign in” link sit on the left, aligned with the content width. The sign-in link is beneath the button and returns to the account login. The photograph of a stylist fitting hair extensions sits on the right and runs to the right edge of the page. From 64rem it starts 1.5rem below the header. Below 64rem the copy stacks above that photograph. The photograph is 16:9 below 48rem, 4:3 from 48rem to 64rem, and fills the column from 64rem. The crop stays on the stylist and the fitting. The 10% sentence is stated once, under Exclusive pricing. The pricing question explains how that price is applied. The hero does not repeat it.

A burgundy section is titled “The professional advantage.” It sits 1.5rem below the hero, and 2.5rem from 64rem. The heading is Cormorant Garamond and centred. The three items are centred. The titles and icons stay champagne. The description under each title is ivory. Three items use champagne line icons: Exclusive pricing, “Enjoy 10% off the collection as an approved professional.”; Three signature methods, “Genius Wefts, Nanos and Invisi Tapes.”; Creative freedom, “Six signature shades and three lengths.” This section has no application action. From 48rem the three items are columns.

“Your creativity. Your signature.” sits beside the photograph of hair extensions in several shades. Below 64rem the photograph stacks above the copy. Explore the collection opens `/collections/hair-extensions`.

“Become an IKONA professional” is a full-width stone section. The heading is Cormorant Garamond, burgundy, and centred. It keeps the three existing steps and does not repeat the application actions. The step numbers are the index, each with a burgundy underline. From 48rem the steps are three columns.

Professional questions use `IkonaAccordion`, kept to 40rem. The answers state only confirmed rules. Apply with a customer account. The form collects the business or salon, the professional type, a UK business postcode, and the methods, and the declaration that the applicant is a hair extension professional. Submitting it does not approve the application. After approval, professional pricing is 10% off the collection and the shop calculates that price. Pending, declined, and suspended applications stay on the retail price. The team reviews the application and makes contact when a decision is made. Shopping at the retail price continues during review. The form does not take a payment. A review time and an application fee are not stated as decided facts. Those open decisions are in `docs/content/completion-register.md`.

The close is a full-width burgundy section. The heading is “Let's create something iconic.” The description is “Become part of the IKONA professional community.” Apply for professional access is the champagne button. Already registered? Sign in returns to the account login. The same sign-in link also sits beneath the hero application button. The page does not calculate a price and it does not show a pound amount. The form itself is a separate page.

### Journal

The journal landing eyebrow is “Inspiration · Expertise · Beauty” in burgundy. The heading and introduction use the full content width. The featured article sits on a stone band that runs the full width of the page. The photograph and text stay aligned with the content width, photograph on the left and text on the right from 64rem. Below 64rem the photograph stays above the text. All articles, Extension guides, Shade matching, Haircare, and Inspiration follow, then the remaining cards. Haircare opens the hair care guide. A subject with no eligible article is omitted. All articles shows every card. Each subject shows the articles in that subject, and the featured band stays only when that article belongs to the subject. Two remaining articles use a two-column grid from 40rem, including at desktop. Three or more use two columns from 40rem and three from 80rem. Card actions share one baseline. After the listing, a full-width burgundy section reads “Your iconic hair journey starts here.” Explore the collection opens `/collections/hair-extensions`. Find your shade opens `/shade-match`.

Choosing a method and Finding your shade use the content width for the header, introduction, date, and hero. The body keeps the reading measure from that same left edge. Finding your shade closes with a full-width burgundy band titled “Become iconic with IKONA”, and Shop the collection opens `/shop`. Related reading is two equal columns when two articles are listed, and the three-column grid when more are listed. Collection cards stay on the existing responsive grid. Below 40rem the article is one column. A draft does not show a publication date. When a published article was updated on the same day it was published, the date is shown once. A call to action does not repeat its button label as the heading. Articles are server-rendered and can be indexed only when publication is approved.

Contact us is a customer-care page, not an article. The introduction invites a question about a shade, an order, or professional access. Customer care comes first and includes a form for a name, an email address, an optional order reference, and a message. Send message does not deliver it, because a customer-care destination has not been approved. Order enquiries and professional enquiries follow, each with space above the heading. The salon photograph is a supporting image of at most 22rem, after the copy on a phone and beside it from 64rem, and it has no caption. The page links to delivery and returns, frequently asked questions, the hair care guide, customer accounts, and professional access. It does not offer Shop the collection, and it does not invent an email, a telephone number, a registered office, or a response time.

Frequently asked questions has no Shop the collection action and no stone boundary.

Privacy policy, Terms and conditions, and Cookie policy have no hero. The header and introduction use the content width, and the body keeps the reading measure from that same left edge.

Delivery and returns is information first. It has no salon hero. Delivery and returns are separate sections. Accordions reserve delivery options, charges, dispatch times, order tracking, cancellation rights, returns, refunds, and faulty or incorrect items. The only confirmed delivery fact is that checkout calculates the charge. A customer-care action opens Contact us. VAT stays with the terms draft and the footer, not on this page. The page does not invent a charge, a timescale, or a returns rule.

`IkonaArticleCard` is the editorial card for that listing and for the homepage previews. It has no border, shadow, radius, or filled button. The photograph is a 3:2 frame. The category is a Montserrat eyebrow. The title is Cormorant Garamond. The description and the “Read article” line are Montserrat. On a desktop grid the card is a full-height column, so the “Read article” lines share one baseline.

Pass `href` only when that article route exists. The whole card is then one link, with the title, description, and “Read article” inside it and no second anchor. Without `href` the card is not a link. The homepage previews omit `href`.

On a fine pointer that can hover, the image scales to 1.035 inside the clipped frame, the title turns burgundy, “Read article” gains an underline, and its arrow moves 4 pixels to the right. The image uses the 450 millisecond editorial timing. The title and arrow use the 220 millisecond interaction timing. `:focus-visible` on the link is the burgundy outline, 2 pixels with a 3 pixel offset. Reduced motion removes the zoom, the arrow movement, and the transitions. The title colour can still change. Explore the journal uses `IkonaTextLink` once `/journal` is published, with the same underline hover and focus outline.

### Basket

Approved on 1 December 2026 and frozen. `docs/design/review/phase-3c-refinement/` and `docs/design/review/phase-3c-acceptance/` are the visual baseline. The first review set remains in `docs/design/review/phase-3c/` and is not the baseline. Do not change this layout, photography, colour, or typography without a new approval.

The drawer opens from the header basket icon and after a successful Add to basket. On a phone it fills the screen and keeps its rows and checkout compact, with one divider between the list and the checkout. From 48rem it is a 29rem panel on the right, over a dark overlay. The heading is “Your basket”, with the pack count and a close button. Lines use the selected shade photograph, the product name, shade, length, pack weight, quantity, the per-pack price when there is more than one pack, the line total, and Remove. Combined weight reads “85 g per pack · 170 g total”, using the actual weight and quantity. A stock adjustment sits in a stone notice and is announced. The subtotal, “Including VAT” when the store’s tax configuration is confirmed, “Delivery calculated at checkout”, Checkout, View basket, and Continue shopping stay at the bottom while the lines scroll.

`/basket` uses the same lines. From 64rem the contents and a stone order summary sit at about 65/35, and the summary stays in view when the viewport is tall enough. Desktop thumbnails are 96 by 128 pixels. Line totals align to the right of the product column. The summary has a serif “Order summary” heading, a prominent subtotal, a full-width Checkout button, and a centred Continue shopping link. Below 64rem the summary is the full content width. Checkout is at least 48 pixels high. The page does not invent a delivery charge, a tax breakdown, or a discount.

An empty basket is centred. The page has one heading, “Your basket is empty”, the outlined basket icon, the collection invitation, and Explore the collection. The drawer keeps its own heading and close control. Beneath the icon it repeats “Your basket is empty” in the serif heading, then the same invitation and button. The drawer subtotal is 22 pixels and medium weight. On a short narrow phone the footer actions sit closer together, while each control stays at least 44 pixels high and the product list still scrolls. The quantity increase control is disabled when Shopify has reported a stock limit and the line has reached it. A native dialog traps focus, closes on Escape, and restores focus to the control that opened it. Background scrolling stops while it is open. Focused basket controls clear the sticky header. Checkout stays unavailable while a basket change is still being saved.

### Checkout

Checkout remains Shopify hosted. The desired branding is the burgundy and ivory palette, the champagne logo, British English, and GBP. Shopify’s checkout editor decides which of those settings are available on the current plan. Do not assume a concept frame can be reproduced, and do not build a local checkout.

Phase 4C applies that identity through Shopify’s own branding controls. On 1 December 2026 the IKONA Development checkout was configured with the burgundy compact wordmark, ivory header and page, stone order summary, burgundy links and accents, opaque fields, Cormorant headings, and Montserrat body text. The record is `docs/design/SHOPIFY-CHECKOUT-BRANDING.md`. Phase 4C is closed. The hosted screenshots are the approved development checkout baseline. This development-store result does not prove production Grow. The hosted checkout keeps the official IKONA logo, burgundy, and ivory, and the storefront typography where Shopify supports it. Buttons, links, form controls, and the order summary follow the storefront within those controls. The review includes the hosted customer sign-in screen where Shopify exposes branding for it, guest and signed-in retail checkout, and desktop and mobile screenshots placed beside the approved storefront and basket. It does not replace the hosted checkout, add unsupported CSS, add a Shopify Plus dependency, or add another payment integration. Where the Grow subscription cannot match a token exactly, the closest supported alternative is recorded before the hosted checkout is accepted. Configuration alone does not close the milestone. Acceptance uses hosted checkout screenshots at 320, 390, 768 and 1440 pixels, saved under `docs/design/review/phase-4c/`, and explicit visual approval. Approved professional checkout is reviewed after Phase 4E.

### Customer account

Phase 4B publishes `/account`, `/account/orders`, `/account/orders/[id]`, and `/account/addresses`. The area is ivory and centred to about 1200 pixels, with the existing serif headings and Montserrat text. Overview, Orders, and Addresses sit beside the section from 64rem. The current section is burgundy and uses `aria-current="page"`. Sign out sits below that navigation on desktop, separated by a divider and 40 pixels, and does not follow the height of the main content. Below 64rem it stays below the account content. The approved header and footer stay unchanged.

The dashboard heading is “My account”. It says “Welcome back, [first name].” when a first name is present, and “Welcome back.” otherwise. Personal details use two columns from 48rem. A missing name, email, or telephone says “Not provided”. Email and telephone are read-only. Empty orders say “You have no orders yet” and “Your orders will appear here once you've placed an order.”, with Explore the collection. A populated row reads `Order #1001`, shows a GBP amount as `£375.00` without a currency suffix, and includes “View order”. The row is one link. A paid order that is not yet fulfilled reads “Preparing your order”. “Dispatched” and “Delivered” appear only when the order or a shipment supports them. Addresses are compact cards, two columns from 48rem, and removal asks for confirmation. Cancel sits beside Remove address when the address can be removed. The default address explains that another address must be set as the default before it can be removed, and that dialog keeps Close. An empty address list says “No address has been saved.” Professional access stays in the existing panel. An existing eligible professional sees “Your professional access is active. You do not need to submit an application.” and “Explore the professional collection”, which opens `/collections/hair-extensions`. That collection already uses the signed-in Shopify context. A pending application says “Your application is currently under review.” and links to “View your application”. An approved eligible application says professional pricing is now active. An approved application that is not eligible says pricing is not currently active and offers Contact us. A declined application says it could not be approved. A suspended account says professional access is currently unavailable. Declined, suspended, and approved-but-inactive accounts use the same Contact us explanation as the footer, because the public contact page is not published. Application status and professional pricing lead the details. The submitted date is the London calendar day. The stored timestamp stays unchanged. Professional pricing reads “Active” or “Not active”. The panel does not use `IkonaEligibility`, show a trade price, an internal note, or the verified address. Customer-facing copy does not name Shopify.

The screenshots in `docs/design/review/phase-4b/` are the frozen visual baseline. They do not replace the retail baselines. The retail customer has no orders, so there is no live order-detail screenshot. Populated order and multiple-address screenshots are labelled test fixtures and are not live Shopify validation. The signed-in live pages were captured before the final Sign out placement and were not recaptured after that development session ended. The fixture screenshots show the approved placement.

## Retail and professional pricing

Retail customers see one Shopify price.

An approved professional customer may see the professional amount, the retail amount labelled “Retail”, and the words “Professional pricing”. Both amounts are supplied by the server from Shopify’s contextual pricing. The 10 percent catalogue adjustment is a Shopify price-list setting, not a front-end formula.

Public catalogue HTML stays retail. Professional responses stay `private, no-store`. The browser cannot submit a company location. The Phase 1B basket sequence is unchanged: identity is set before lines are added, and a checkout URL is returned only when Shopify applied the approved purchasing context.

## Responsive behaviour

- Compact burgundy header and the champagne IKONA wordmark on mobile.
- Full-screen navigation rather than a shrinking desktop bar.
- Search, account, and basket remain available without opening the menu, on desktop and in the mobile header bar. The mobile menu does not repeat those icons. Account is also a text item under Our story.
- Shade swatches and length options wrap. They do not shrink below 44 pixels. The product page keeps its six swatches and three lengths on one row.
- Primary actions become full width below 48rem.
- Selectors remain native radios and inputs so keyboard and screen-reader behaviour is unchanged.
- Basket lines stack the stone frame beside the details, then the summary follows.
- Journal text stays at the body size and reading width. It does not scale down to fit a viewport.
- Do not place an entire desktop hero, three collections, and the journal into one mobile screen.

## Accessibility

- WCAG 2.2 AA is the minimum.
- Keyboard order follows the visual order. Skip to content remains the first control.
- Focus is always visible. On burgundy, the outline is champagne.
- Labels are visible. Placeholder text is not a label.
- Shade and length use radio inputs inside a fieldset.
- Errors are text connected with `aria-describedby`.
- Status is not communicated by colour alone.
- `prefers-reduced-motion: reduce` removes transitions and keeps scroll immediate.
- Text uses the root font size so browser zoom and text scaling work.
- Images have alternative text or are hidden when decorative.
- Targets are at least 44 by 44 pixels.
- The hero reserves its aspect ratio. Prices and buttons do not wait on client-only data.

Core Web Vitals targets remain those in `docs/SEO-STRATEGY.md`: LCP 2.5 seconds, INP 200 milliseconds, and CLS 0.1 at the 75th percentile. The global `noindex` remains until publication is approved.

## Phase 2B freeze

The homepage visual design is frozen. No further visual change is required. The approved order stays: announcement and header, hero, collections, shade match, The IKONA difference, professional access, journal, newsletter, footer. Photography, colours, and typography stay as implemented. Do not restack the mobile collection rows or the shade grid. Do not replace the header, footer, or navigation treatment. The screenshots in `docs/design/review/phase-2c/` are the regression reference for that freeze.

Breakpoints used by the homepage:

| Width | Use |
| --- | --- |
| Below 21rem | Header wordmark and column gap tighten so four 44 pixel controls still fit at 320 pixels |
| Below 24rem | Shade gallery is two columns |
| From 24rem | Shade gallery is three columns. This covers 390 pixels and the tablet |
| Below 48rem | Collection cards are rows. Primary buttons are full width. Hero heading is three lines |
| From 48rem | Collection cards are columns. Hero heading is two lines. Professional photograph is 4:3 |
| From 64rem | Desktop type, six shade columns at 2:3, hero at the 4rem ceiling, professional 50/50 split, footer columns |

Reusable pieces for the next pages:

- `SiteHeader`, `SiteFooter`, `BrandLogo`, and `IkonaIcon` for chrome.
- `IkonaHeroHeading` for the homepage headline only. Other pages use one sentence-case H1.
- `IkonaSectionHeading`, `.ikona-eyebrow`, `.ikona-intro`, and `.ikona-body` for section type.
- `IkonaButton`, `IkonaTextLink`, and `IkonaDialog` for actions. An unpublished destination is a button that opens a dialog. It is not an `href`.
- `IkonaCollectionCard` and `IkonaArticleCard` become one link only when `href` is passed.
- `IkonaShadeImage` for a shade photograph. The homepage crops the frame. The file keeps its own ratio and `srcset`.
- `IkonaProductCard`, `IkonaPrice`, `IkonaShadeSelector`, `IkonaLengthSelector`, `IkonaQuantity`, `IkonaStock`, and `IkonaBasketLine` are ready for catalogue and basket pages. They do not fetch Shopify.

Every content image has width, height, and alternative text. The hero is prioritised. Later images use `loading="lazy"` and `decoding="async"`. Shade images use `srcset`. Ratios are reserved with `aspect-ratio`, so the layout does not jump when the file arrives. Public pages do not link to `/journal`. The header account control links to the account dashboard or to sign-in.

The homepage still depends on provisional material. Campaign and salon frames in `config/homepage/imagery` are development photographs. Shade files are provisional extracts, not a commercial colour reference. Shade names in `config/catalogue/shades.json` are the working set and still need verification against the live products. Homepage sentences in `shared/content/homepage.ts` are proposed copy. The newsletter form does not submit and does not store an address. Privacy, terms, cookies, search, and journal explain that they are not published. Professional access on the homepage links to `/professionals`. The header account control opens the account dashboard or starts sign-in. The VAT number is omitted. The development site stays `noindex, nofollow`.

## Implementation

```vue
<IkonaProductCard title="IKONA Genius Weft" pack-weight="85 g">
  <template #price>
    <IkonaPrice amount="375.00" />
  </template>
  <IkonaButton full-width>Add to basket</IkonaButton>
</IkonaProductCard>
```

For an eligible professional session, pass both amounts through. Do not compute the second one:

```vue
<IkonaPrice professional amount="337.50" retail-amount="375.00" />
```

Those two strings are fixtures in the showcase. A shop page passes the strings Shopify returned.

A new page uses `ikona-container`, one H1, `IkonaSectionHeading` for sections, and the shared buttons. It does not add a colour in the Vue file. Shared components are covered by a test that rejects a hex value.

The showcase at `/dev/design-system` demonstrates the tokens, type, buttons, product cards, selectors, basket specimens, forms, notices, accordion, dialog, and drawer. It is the review surface for this phase.

## Design references

The supplied frames are listed in `docs/design/README.md`. Primary screens are under `docs/design/references/desktop/` and `docs/design/references/mobile/`. Earlier explorations in `references/alternatives/` do not override the selected direction. Do not copy imagery out of a mockup into the shop, and do not publish the sample claims, reviews, delivery prices, or card details drawn in those frames.

These references disagree with the system. The system wins:

- `desktop/checkout.png` draws a full checkout with card fields, PayPal, and delivery totals of £4.95 and £9.95. Checkout stays on Shopify. No card field is built here, and no delivery price is typed into the page.
- `desktop/product.png` shows 86 reviews, star ratings, and performance lines such as “100% Remy human hair” and “up to 12 months”. Reviews and those claims are not approved. Do not mark them up or invent them.
- The homepage and product frames state free UK delivery, ethical sourcing, and a 14-day return. Those statements wait for approved copy. They are not part of the component.
- `desktop/product.png` repeats “85g” inside each length option. Pack weight stays a fixed label beside the selectors. It is not a second choice.
- `desktop/homepage.png` uses an ivory header and a dark wordmark. `mobile/navigation.png` and the approved direction use a burgundy bar and the official champagne logo. Build the shared header in burgundy with that logo. The ivory desktop header is not the rule.
- `desktop/homepage.png` stacks the hero on three lines, and `mobile/homepage.png` sets it in sentence case. The approved hero is uppercase Montserrat Light. Desktop breaks after “HAIR”: “WHERE HAIR” then “BECOMES ICONIC.” Below 48rem it is three lines: “WHERE HAIR”, “BECOMES”, then “ICONIC.”
- The desktop frames track navigation labels widely. Approved desktop labels are smaller, uppercase, and tracked at 0.06em. Professional access is an outlined control after the consumer labels.
- The homepage hero is “WHERE HAIR BECOMES ICONIC.” in Montserrat Light. “ICONIC.” is the italic. Supporting headings stay in sentence case and in Cormorant Garamond.

## Publication copy

These claims are not approved. Do not publish them, including when a reference frame shows them:

- Ethical sourcing.
- Remy hair.
- A specific hair lifespan.
- Free delivery.
- A specific delivery time.
- 14-day returns.
- Customer reviews or ratings.

Use neutral, brand-led copy until the product specification and the commercial policies are confirmed. Prices, stock, and eligibility still come from Shopify.

## Outstanding decisions

- `public/favicon.svg` remains a placeholder. It is not the logo. The header and footer use the outlined wordmarks in `public/brand`.
- The shared header is burgundy on every page. Search stays closed until that route is published. The account dashboard and the basket are published.
- Approved commercial photography, including shade photographs, has not been supplied. The reference frames are not those assets.
- Whether the retail reference price is always shown to a professional customer, or only beside a discounted amount, needs a merchandising decision. The component supports both amounts.
- Final VAT wording depends on the outstanding VAT verification. Do not add a separate VAT line unless Shopify returns one.
- Development checkout branding is approved. The Grow editor cannot set button label colour, field borders, corner radius, or a custom font file. Production checkout branding has not been configured.
- Newsletter submission remains the existing signup service. The field in this system is visual until that connection is approved.
- The registered company name, jurisdiction, and company number are published in the footer. The registered office address is not shown. The VAT registration number stays unpublished until it is confirmed. `company.vatNumber` remains null, and the footer does not render it.
- Sticky add to basket is specified. Its exact scroll threshold is a Phase 3 product-page decision. The homepage does not use that bar.
- Three product-page ideas are recorded and are not part of the current basket work: a “Notify me when available” action, a more compact mobile gallery, and an enlargement control drawn on the main photograph.

## Maintenance

Update this document in the same change as a token, a shared component, or a page pattern. Do not let a page invent a parallel style.
