# Phase 5F editorial refinement

Visually approved on 3 December 2026 at 320, 390, 768, and 1440 pixels. The approval covers the design, the responsive layout, and the editorial structure of Hair Quality, the Length Guide, Extension Methods, Our Story, Professional Access, and the public `/professionals` page. It does not approve the copy for publication, the development photographs, or any unverified product claim. No further general visual refinement is approved. The screenshots in `docs/design/review/phase-5f/` are the visual regression baseline.

`/professionals` remains the only public professional access page. The Professional Access draft is a private preview of that same page. It does not add a second route.

Private drafts stay out of the public content collection, the sitemap, and the production dump. Approval notes render only in the private review experience, inside a collapsed control, and only while the record is unpublished. Catalogue construction photographs stay behind the editorial session route. No replacement photograph has been generated or placed in `public/`.

## Image replacement register

Current files are development assets. Aspect ratio is the frame used on the page. Approval status is unapproved until a commercial photograph is supplied and accepted.

| Current image | Intended replacement | Aspect ratio | Usage | Approval |
| --- | --- | --- | --- | --- |
| `config/catalogue/imagery/genius-weft-texture.jpg` | Genuine hair texture | 4:3 hero | Hair Quality hero | Unapproved |
| `config/homepage/imagery/collection-wefts.jpg` | Genuine blonde texture, then a separate length photograph | 4:5 split, and 4:3 hero | Hair Quality split; Length Guide hero | Unapproved, repeated |
| `public/images/shades/*.webp` | Genuine shade photography | 3:4 | Hair Quality shade row | Unapproved provisional swatches |
| `config/homepage/imagery/collection-nanos.jpg` | Genuine brunette texture | Full-bleed | Hair Quality bleed | Unapproved, also a collection card |
| `config/homepage/imagery/journal-style.jpg` | Genuine care photograph | 4:5 | Hair Quality care split | Unapproved |
| `config/homepage/imagery/journal-shade.jpg` | Methods lifestyle | 4:3 hero | Extension Methods hero | Unapproved |
| `config/catalogue/imagery/genius-weft-primary.jpg` | Genuine weft, then separate packaging | 4:5 | Methods weft feature; Our Story luxury details | Unapproved, repeated |
| `config/catalogue/imagery/nano-extensions-application.jpg` | Genuine nano construction | 4:5 | Methods nano feature | Unapproved |
| `config/catalogue/imagery/invisi-tapes-primary.jpg` | Genuine tape construction | 4:5 | Methods tape feature | Unapproved |
| `config/homepage/imagery/salon.jpg` | Consultation or brand interior, not claimed as an IKONA salon | 4:3 hero | Our Story hero; Professional Access hero; `/professionals` hero | Unapproved, repeated |
| `config/homepage/imagery/journal-care.jpg` | Brand detail | 4:5 | Our Story belief split | Unapproved |
| Not supplied | Three photographs of one model at 20, 22 and 24 inches | 3:4 | Length comparison slots | Outstanding |
| Not supplied | Genuine IKONA product and packaging | 4:5 | Our Story luxury details | Outstanding. The weft photograph is only the slot. |
| Not supplied | Consultation photograph | 4:3 or 4:5 | Professional Access | Outstanding |

Collection cards on Hair Quality and the Length Guide reuse `collection-wefts.jpg`, `collection-nanos.jpg` and `collection-tapes.jpg`. Those are the same homepage collection photographs.

Priority for the next photography approval, in order: product and packaging, texture, construction, consultation, then the three length-comparison photographs of one model.

## Copy and structure still awaiting approval

- Verified hair quality: fibre, construction and care beyond the catalogue lengths, shades and pack weights. Origin, processing, certification, ethical sourcing and longevity stay unstated.
- Length comparison stays typographic until three approved photographs exist. The component already accepts one frame per length.
- Method comparison can take further columns only after each attribute is verified. No fitting guidance has been added.
- Our Story does not name a founder. The closing no longer repeats the pull quote.
- Professional pricing remains the existing 10% saving. The headline is “Exclusive professional pricing.” Application processing, eligibility and Shopify pricing are unchanged.

## Client build measurement

Measured from the production build on 3 December 2026. No optimisation was applied. The Vite client total is the sum of every emitted client asset, not the JavaScript a route downloads.

| Asset | Files | Raw | Gzip, each file summed |
| --- | ---: | ---: | ---: |
| All of `.output/public/_nuxt` | 126 | 5,113,799 bytes | 3,855,601 bytes |
| JPEG photographs | 9 | 3,020,625 bytes | 2,914,233 bytes |
| JavaScript | 102 | 951,140 bytes | 324,405 bytes |
| SQLite WebAssembly | 1 | 864,752 bytes | 401,933 bytes |
| Fonts | 8 | 199,652 bytes | 199,876 bytes |
| CSS | 4 | 77,471 bytes | 14,969 bytes |

The 3.86 MB gzip figure is that asset total. The photographs account for most of it. The SQLite WebAssembly file and its worker are in the build because Nuxt Content ships a client database. They are not referenced by the initial HTML of the storefront routes below.

Initial JavaScript is the entry script plus the `modulepreload` scripts in the rendered production document. Prefetch hints are separate and are not included in these totals. Each file was gzip-compressed on its own.

| Route | Initial scripts | Raw | Gzip |
| --- | ---: | ---: | ---: |
| `/` | 19 | 277,083 bytes | 102,854 bytes |
| `/shop` | 19 | 267,971 bytes | 99,995 bytes |
| `/professionals` | 21 | 274,569 bytes | 102,460 bytes |
| `/products/genius-weft` | 26 | 297,962 bytes | 111,247 bytes |
| `/collections/hair-extensions` | 24 | 284,798 bytes | 106,681 bytes |
| `/basket` | 14 | 264,413 bytes | 98,237 bytes |

The shared entry is 220,840 bytes, 80,767 bytes gzipped. The same documents also prefetch four JavaScript files, 6,885 bytes raw and 3,397 bytes gzipped. One of those prefetch files names the content database. The homepage document references 18 JPEG addresses as images. Those are image transfers, not JavaScript. This local render is not a field performance measurement.
