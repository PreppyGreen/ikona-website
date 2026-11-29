# IKONA design system

Phase 2A defines the visual language and the shared components. It does not publish the homepage, shop, product pages, journal, basket, or account. Those pages follow this document in a later approved phase.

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
- Use the official logo file once it is supplied.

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
| `--color-champagne-hover` | Champagne hover | `#F3E6CF` | `bg-champagne-hover` |
| `--color-ivory` | Warm Ivory | `#FAF7F2` | `bg-ivory` |
| `--color-stone` | Warm Stone | `#EBE1D5` | `bg-stone` |
| `--color-line` | Soft Stone | `#D9CFC3` | `border-line` |
| `--color-espresso` | Warm Black | `#241D1C` | `text-espresso` |
| `--color-muted` | Muted Taupe | `#726762` | `text-muted` |
| `--color-ink-soft` | Secondary text | `#675C54` | `text-ink-soft` |
| `--color-white` | White | `#FFFFFF` | `bg-white` |

`--color-ink-soft` is the secondary text colour that passes on both ivory and stone. The original muted taupe passes on ivory at 5.13:1 and fails on stone at 4.24:1, so it is reserved for ivory-only captions.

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
- Header, once Phase 2B replaces the draft shell: deep burgundy announcement, burgundy bar, champagne logo.
- Footer: stone background, espresso headings, secondary text.
- Primary action on ivory: burgundy fill, ivory label. Hover: deep burgundy.
- Primary action on burgundy: champagne fill, deep burgundy label. Hover: `#F3E6CF`.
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

Functional text uses self-hosted Montserrat, SIL Open Font License 1.1, files `app/assets/fonts/montserrat-latin-400.woff2` and `montserrat-latin-500.woff2`. The licence is beside them. Only Latin, only weights 400 and 500, and no italic. `@font-face` is in `app/assets/css/main.css`. The browser requests those files from this site. It does not call a font host. If a file is unavailable, the stack falls back to Avenir Next, then Segoe UI.

Editorial headings and the homepage hero use self-hosted Cormorant Garamond, also SIL Open Font License 1.1, files `app/assets/fonts/cormorant-garamond-latin-400.woff2` and `cormorant-garamond-latin-500.woff2`. The licence is `app/assets/fonts/CormorantGaramond-OFL.txt`. Only Latin, only weights 400 and 500, and no italic. If a file is unavailable, the stack falls back to Iowan Old Style, then Palatino, Palatino Linotype, and Georgia.

The content-security policy allows fonts from `'self'` only.

Montserrat 400 is body, small text, prices, form labels, and captions. Montserrat 500 is navigation, eyebrows, and buttons. Cormorant Garamond 400 is the hero, so the capitals stay light. Cormorant Garamond 500 is display, H1 to H4, the editorial introduction, and product titles. No heavier weight, and no italic, is loaded.

The homepage hero uses `.ikona-hero`: Cormorant Garamond 400, uppercase, with 0.06em tracking and a line height of 1.05. The words are “WHERE HAIR BECOMES ICONIC.” Each line is a `.ikona-hero-line`. From 64rem those lines are blocks, so the desktop heading is:

WHERE HAIR
BECOMES ICONIC.

Below 64rem the lines stay inline. The sentence wraps on spaces and must not overflow the container. `.ikona-hero-mobile` keeps that natural wrap so the mobile specimen can be reviewed on a wide screen. Do not force a third line, and do not set the second line to `nowrap` where it would run past the content width. Every other heading stays in sentence case.

The logo is not a text style. Phase 2B uses a burgundy header and the official champagne IKONA logo on every page. Do not redraw it with Montserrat or Cormorant Garamond, and do not use `public/favicon.svg` as the logo. The logo file has not been supplied. The showcase reserves the place with the words “Official champagne logo”.

| Style | Face | Mobile | Desktop | Line height | Tracking |
| --- | --- | --- | --- | --- | --- |
| Homepage hero | Cormorant Garamond 400, uppercase | 2.5rem | 4rem | 1.05 | 0.06em |
| Display | Cormorant Garamond 500 | 2.5rem | 4rem | 1.1, then 1.05 | −0.02em |
| H1 | Cormorant Garamond 500 | 2.25rem | 3rem | 1.15, then 1.1 | −0.02em |
| H2 | Cormorant Garamond 500 | 1.75rem | 2.25rem | 1.2, then 1.15 | −0.02em |
| H3 | Cormorant Garamond 500 | 1.5rem | 1.75rem | 1.25 | −0.02em |
| H4 | Cormorant Garamond 500 | 1.25rem | 1.5rem | 1.3 | −0.02em |
| H5 | Montserrat | 1.125rem | 1.125rem | 1.4 | 0 |
| H6 | Montserrat | 1rem | 1rem | 1.75 | 0 |
| Editorial introduction | Cormorant Garamond 500 | 1.25rem | 1.25rem | 1.6 | −0.02em |
| Body | Montserrat | 1rem | 1rem | 1.75 | 0 |
| Small | Montserrat | 0.875rem | 0.875rem | 1.45 | 0 |
| Eyebrow | Montserrat 500 | 0.75rem | 0.75rem | 1.35 | 0.16em, uppercase |
| Navigation | Montserrat 500 | 0.875rem | 0.75rem | 1.45 | 0.06em, uppercase |
| Button | Montserrat 500 | 0.875rem | 0.875rem | 1.25rem | 0.04em, sentence case |
| Product title | Cormorant Garamond 500 | 1.25rem | 1.5rem | 1.3 | −0.02em |
| Price | Montserrat | 1rem | 1rem | 1.5 | tabular numbers |
| Form label | Montserrat | 0.875rem | 0.875rem | 1.45 | 0 |
| Caption | Montserrat | 0.75rem | 0.75rem | 1.5 | 0 |

Classes: `ikona-hero`, `ikona-hero-line`, `ikona-hero-mobile`, `ikona-display`, `ikona-h1` through `ikona-h6`, `ikona-intro`, `ikona-body`, `ikona-small`, `ikona-eyebrow`, `ikona-nav`, `ikona-nav-professional`, `ikona-price`, `ikona-label`, and `ikona-caption`. Desktop sizes change at 64rem. Body, navigation, buttons, prices, labels, and captions use Montserrat.

The draft homepage still uses its own utilities. Phase 2B adopts these classes. Do not restyle that draft as part of a token change.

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

Editorial pages keep the introduction and article body inside the reading width. Product grids may use the full content width. A photograph may bleed, but the heading and the shopping action return to the container.

Do not stretch a desktop composition into one mobile screen. Stack sections in the same order and give each section its own vertical space.

Safe areas use `env(safe-area-inset-bottom)` on the sticky action and the mobile drawer.

## Components

Components are presentational. They accept Shopify values. They do not fetch the catalogue, create a basket, or submit an application.

### Navigation

Specified here for Phase 2B. The current `SiteHeader` and `SiteFooter` remain the draft shell so the homepage check stays valid. The draft header is sticky, so the menu button stays available after “Skip to content” and when the announcement wraps on a phone.

- Announcement: deep burgundy, centred champagne eyebrow, one short line. No delivery or promotion claim until the copy is approved.
- Desktop header: burgundy bar. The official champagne IKONA logo is at the left. Consumer labels follow, in order: Shop, Shade Match, Journal, Our Story. They use `.ikona-nav`: Montserrat 500, uppercase, 0.75rem from 64rem, with 0.06em tracking. Professional access follows those labels. It uses `.ikona-nav-professional`: the same type, with a champagne outline, and it is not mixed into the consumer labels. Search, account, and basket are 44 pixel icon buttons after the labels. Basket shows a quantity only when the session has a count from Shopify, and the accessible name includes that quantity when it is shown.
- Shop disclosure: a panel listing published collections only. Genius Wefts, Nanos, and Invisi Tapes are the intended entries once those routes exist.
- Mobile header: the same burgundy bar, compressed. A 44 pixel button opens and closes the menu and exposes `aria-expanded`.
- Mobile navigation: full screen, burgundy, the same consumer order, then the outlined Professional access control, then search, account, and basket. Labels stay at 0.875rem. Escape closes it. Focus returns to the button. Focus on the burgundy header is champagne.
- Search, account, and basket: `IkonaIcon` inside an icon button. The accessible names are “Search”, “Account”, and “Basket”. On burgundy the button uses `.ikona-button-icon-brand`, so the icon is champagne. Results are a later phase and stay out of the index while they are drafts.
- Account: “Account” for a retail customer. Professional eligibility is not shown in the header.
- Breadcrumbs: small text, espresso, separators are decorative.
- Footer: stone, four groups, secondary text, no newsletter capture in the draft. The wordmark in the draft footer is temporary type, not the logo.
- Professional access: the outlined header control above, and a champagne or inverse action in brand sections. It returns the shopper to consumer shopping from the professional page.

### Buttons and links

`IkonaButton` variants:

| Variant | Surface | Rest | Hover | Focus | Disabled |
| --- | --- | --- | --- | --- | --- |
| `burgundy` | Ivory | Burgundy / ivory | Deep burgundy | Burgundy outline on the ivory around it | Ivory / muted |
| `champagne` | Burgundy | Champagne / deep burgundy | `#F3E6CF` | Champagne outline on the burgundy around it | Ivory / muted |
| `outline` | Ivory | Espresso border | Stone fill | Burgundy outline | Ivory / muted |
| `inverse` | Burgundy | Ivory border and label | Deep burgundy fill | Champagne outline | Ivory / muted |
| `text` | Any light surface | Espresso, no fill | No decoration beyond the focus outline | Burgundy outline | Ivory / muted |
| `icon` | Ivory | 44 pixel square | Stone fill | Burgundy outline | Ivory / muted |

`fullWidth` makes the action 100 percent wide. Use it for the mobile primary action. `loading` sets `aria-busy` and a visually hidden “Loading”, and disables the control. `IkonaTextLink` is a burgundy link with a decorative arrow.

Transitions run for 150 milliseconds only when the user has not requested reduced motion. Hover styles apply only for fine pointers.

### Ecommerce

- `IkonaProductCard`: 4:5 media frame, product title, optional summary, pack weight, price slot, and an action. The frame says “Photograph to be supplied” until an approved asset exists. Cards do not link until the product route is published.
- `IkonaPrice`: formats a `1234.56` string as GBP. Any other string becomes “Price unavailable”. `professional` shows the eyebrow “Professional pricing”. `retailAmount` shows “Retail” and the formatted reference. The component never derives one amount from the other.
- `IkonaStock`: “In stock”, “Low stock”, or “Out of stock”. The parent decides the state from Shopify inventory.
- `IkonaShadeSelector`: radio group, 44 pixel stone swatch, shade name and code. The swatch is a placeholder, not a hair-colour approximation.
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
- Journal card: 3:2 image, eyebrow category, serif title, caption. No card until an article exists.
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
- Professional application: salon name, email, evidence file, and method. It is not wired to a submission endpoint in this phase.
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
| Shade swatch | 1:1, 44 pixels | The approved shade photograph. Never a CSS approximation presented as the shade |
| Journal card | 3:2 | The subject stays inside the centre 80 percent |
| Editorial split | 4:5 | Stacks above the copy on mobile |

Every image has width, height, and alternative text that describes the picture. Decorative frames use an empty alternative. The hero image is prioritised. Other images lazy-load. Reserve the ratio so the page does not jump.

`config/catalogue/imagery` contains development images used to provision the development store. They are not the design-system photography. Generated concepts are references only.

## Page patterns

### Homepage

Order: announcement and navigation, burgundy hero with “Where hair becomes iconic.”, Shop collections, Professional access, a short benefit row, Genius Wefts, Nanos, Invisi Tapes, shade matching, the brand story, the professional network, the journal, the newsletter, and the footer.

The draft homepage already uses the headline and in-page links. Phase 2B replaces it. Until then it must not link to unpublished routes.

### Shop and collection

An editorial introduction inside the reading width, then a responsive product grid: one column on mobile, two on tablet, three on desktop. Filters for shade and length stay visible. Prices come from Shopify. Guidance sits after the grid, not between the shopper and the first product.

### Product

Gallery, name, description, Shopify price, “Including VAT” only when that price is the VAT-inclusive amount Shopify returned, shade, length, pack weight, quantity, stock, shade guidance, and add to basket. Details follow in accordions: information, application, aftercare, and delivery. Related journal content comes last. Shade guidance links to an approved article. It is not an automated matcher.

The sticky add-to-basket bar appears on mobile when the main action would leave the viewport. It repeats the selected shade, length, and price.

### Professional access

A burgundy or split hero with salon imagery, the benefits that have been approved, an application form, a sign-in link for an existing professional customer, and a clear return to the consumer shop. Do not show trade prices on this public page.

### Journal

A landing page with one featured article, category eyebrows, and cards. An article has one H1, a short introduction, the body in the reading width, approved product cards where relevant, and related articles. Articles are server-rendered and can be indexed only when publication is approved.

### Basket

Each line shows the product, shade, length, quantity, and Shopify price. The summary shows Shopify subtotal, delivery, and total. The checkout button is visually primary. Recommendations are optional and sit below the summary.

### Checkout

Checkout remains Shopify hosted. The desired branding is the burgundy and ivory palette, the champagne logo, British English, and GBP. Shopify’s checkout editor decides which of those settings are available on the current plan. Do not assume a concept frame can be reproduced, and do not build a local checkout.

### Customer account

Navigation for profile, orders, addresses, and professional eligibility. Orders and addresses render what Shopify returns, including the empty state. Eligibility uses `IkonaEligibility`. Signing out is a text button, not the primary shopping action.

## Retail and professional pricing

Retail customers see one Shopify price.

An approved professional customer may see the professional amount, the retail amount labelled “Retail”, and the words “Professional pricing”. Both amounts are supplied by the server from Shopify’s contextual pricing. The 10 percent catalogue adjustment is a Shopify price-list setting, not a front-end formula.

Public catalogue HTML stays retail. Professional responses stay `private, no-store`. The browser cannot submit a company location. The Phase 1B basket sequence is unchanged: identity is set before lines are added, and a checkout URL is returned only when Shopify applied the approved purchasing context.

## Responsive behaviour

- Compact burgundy header and champagne logo on mobile, once the logo file exists.
- Full-screen navigation rather than a shrinking desktop bar.
- Search, account, and basket remain available without opening the menu on desktop, and inside the full-screen menu on mobile as well as the header icons when space allows.
- Shade swatches and length options wrap. They do not shrink below 44 pixels.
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
- `desktop/homepage.png` stacks the hero on three lines, and `mobile/homepage.png` sets it in sentence case. The approved hero is uppercase Cormorant Garamond. Desktop breaks after “HAIR” only: “WHERE HAIR” then “BECOMES ICONIC.” Mobile wraps on spaces.
- The desktop frames track navigation labels widely. Approved desktop labels are smaller, uppercase, and tracked at 0.06em. Professional access is an outlined control after the consumer labels.
- The homepage hero is “WHERE HAIR BECOMES ICONIC.” in Cormorant Garamond. Supporting headings stay in sentence case.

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

- The official champagne-on-burgundy logo file has not been supplied. `public/favicon.svg` is a placeholder and is not the logo. The mockups draw a wordmark; do not trace it. Phase 2B places that file in the burgundy header.
- The shared header is burgundy with that logo on every page. The live draft header is still the ivory shell and waits for Phase 2B. The showcase specimens show the approved bar, the label order, the outlined Professional access control, and the icon buttons.
- Approved commercial photography, including shade photographs, has not been supplied. The reference frames are not those assets.
- Whether the retail reference price is always shown to a professional customer, or only beside a discounted amount, needs a merchandising decision. The component supports both amounts.
- Final VAT wording depends on the outstanding VAT verification. Do not add a separate VAT line unless Shopify returns one.
- Shopify checkout branding has not been configured, and the plan may not permit every brand element.
- Newsletter submission remains the existing signup service. The field in this system is visual until that connection is approved.
- Company details, the VAT number, and the registered address are unpublished.
- Sticky add to basket is specified. Its exact scroll threshold is a Phase 2B product-page decision.

## Maintenance

Update this document in the same change as a token, a shared component, or a page pattern. Do not let a page invent a parallel style.
