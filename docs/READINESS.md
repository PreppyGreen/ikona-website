# UAT readiness

4 December 2026. The production build contains the accepted customer website. UAT deployment is prepared and has not been run. Indexing stays off. UAT basic authentication is configured for the next deployment and has not been applied to AWS. Production Shopify and DNS stay unchanged.

## What the build contains

These customer routes return 200 from the UAT Lambda bundle (`NUXT_PUBLIC_ENVIRONMENT=uat`, site URL `https://uat.ikonahair.com`):

- `/`, `/shop`, `/collections/hair-extensions`, `/products/genius-weft`
- `/professionals` and `/professionals/apply`
- `/about`, `/hair-quality`
- `/journal`, `/journal/choosing-a-method`, `/journal/finding-your-shade`
- `/colour-guide`, `/length-guide`, `/guides/methods`, `/haircare-guide`
- `/faq`, `/contact`, `/delivery-returns`
- `/privacy-policy`, `/terms`, `/cookie-policy`
- Basket and account routes, which stay private

Alias paths 301 to the canonical page. Examples: `/stories/our-story` to `/about`, `/guides/length` to `/length-guide`, `/journal/caring-for-extensions` to `/haircare-guide`.

Header and footer links use those canonical paths. Shade guidance in the header, footer, homepage, shop, product page, and journal close goes to `/colour-guide`. Sentences that describe the development shade photographs link to `/#shade-match`.

Professional Access is the Vue page at `/professionals`. There is no second markdown page.

Every checked HTML response sends `X-Robots-Tag: noindex, nofollow, noarchive` and a matching robots meta tag. The about page does not emit a canonical URL or an Open Graph URL on the UAT host. The public runtime config still records the UAT site URL so the indexing check can refuse it. A forwarded `uat.ikonahair.com` host stays denied.

## What stays out of the production build

| Route or feature | Reason |
| --- | --- |
| `/shade-match` | The interactive shade tool. Its copy describes development photographs. It returns 404 unless the server is the local development environment. Customer shade guidance uses `/colour-guide` and the homepage shade section. |
| `/preview/editorial/*` | Fixture and draft preview. Returns 404 in the production build. |
| `content/editorial/private` fixtures and `content/editorial/draft` | Technical fixtures and held compatibility drafts. They are not customer content and are excluded from the public collection. |
| `/_studio` and `/editorial/private` | Local authoring. Studio is not operational. |
| `/dev/design-system` | Development component showcase. |
| `/account/dev`, `/account/review`, `/professionals/review`, `/admin/professionals` | Staff and fixture screens. Closed outside local development. |
| `/search` | No results page. The header explains that search is not published. |
| Contact form submission | The form validates in the browser and does not send. There is no enquiry API. |
| Newsletter registration | The homepage field does not submit and does not keep an address. |
| Analytics, advertising, and a cookie preference centre | Not implemented. No non-essential tracking is present, so a consent banner is not required yet. It becomes a launch blocker if tracking is added. |
| Sitemap | Not generated. Indexing is off. |
| Production Shopify, payment enforcement, two-account isolation, and revocation of an already issued checkout URL | Not proven. These remain launch gates. |

## Facts the pages still withhold

The pages are in the build. These facts are not invented in the customer copy:

- Registered office, VAT number, customer-care email, and telephone.
- Delivery times, standing delivery charges, the returns window, the condition of returned goods, and who pays for a return.
- A final privacy notice: retention, lawful bases, and a privacy contact.
- A verified shade directory or a promise that a shade will match.
- Washing, heat, colouring, and removal instructions.
- A fitting recommendation for wefts, nanos, or tapes.

Company number 17571770 is published. The footer states it.

## Search protection

Indexing is allowed only when the environment is `live`, `NUXT_PUBLIC_INDEX_LIVE` is exactly `true`, and the site URL is a non-local host that is not `uat.ikonahair.com`. The UAT hostname denies indexing even if the live flag is set. The default flag is empty. `.env.example` names `NUXT_PUBLIC_INDEX_LIVE` and leaves it empty.

`public/robots.txt` is `User-agent: *` and `Disallow: /`. It does not mention a sitemap. The file is in `.output/public/robots.txt`. The Lambda handler returns 404 for `/robots.txt`. CloudFront serves that path from the assets bucket, without the basic-authentication function. The deploy job syncs `.output/public` to that bucket and invalidates the distribution. Deployed CloudFront behaviour is checked after the UAT deployment.

`infrastructure/parameters/uat.json` sets `EnableBasicAuth` to `true` and leaves the token empty. The deploy script builds that token from `IKONA_BASIC_AUTH_USERNAME` and `IKONA_BASIC_AUTH_PASSWORD` and does not print it. The live parameter file remains `false`. The template rule rejects basic authentication for any domain other than `uat.ikonahair.com`.

The parameter file still contains the placeholder certificate ARN and an empty origin secret. Those values are not applied. An existing stack keeps the certificate and origin secret already deployed. A new stack is refused until both are supplied outside git, because an empty origin secret makes every CloudFront request fail the origin check. The pipeline has no production job. `uat.ikonahair.com` had no public DNS record at the pre-deployment check. This repository does not change DNS. The CircleCI setup steps are in `docs/DEPLOYMENT.md`.

## Cache

On the local development server, published editorial responses are `public, max-age=0, s-maxage=60, stale-while-revalidate=300`. In the UAT production bundle the same pages are `private, no-store` because the content-security-policy includes a nonce. Public HTML must not be cached when it carries a nonce. That is existing policy.

## Checks

| Check | Result |
| --- | --- |
| Unit tests | 38 files, 223 tests passed |
| Lint | Passed |
| Typecheck | Passed |
| Playwright | 26 tests passed |
| UAT production build | Passed. Client 9.56 MB (8.20 MB gzip). Nitro 2.67 MB. Nuxt Content processed 15 published files. |
| Lambda invoke | Payload 2.0 checks passed, including origin-secret rotation with the fixture secrets in the script |
| Customer routes on that bundle | The routes listed above returned 200. Closed routes returned 404. `/stories/our-story` returned 301 to `/about`. |
| `npm run validate:infra` | Passed locally with AWS SAM CLI 1.174.1. `website.yaml`, `certificate.yaml`, and `cloudfront-alarms.yaml` are valid. The command does not deploy. The first CircleCI verify failed because `pip3` is not in the Node 24 image. The job now installs Python and SAM inside a virtual environment. |
| Public assets | The client bundle contains the fixture and approval-note labels that belong to the editorial components. It does not contain the private fixture articles. The generated published sources do not contain those fixtures, the compatibility drafts, or a Shopify token. `.env` is not in the change set. |
| Preserved work | Recent customer routes, copy, and imagery stay in the build. Frozen Phase 4D and professionals-engagement screenshots that the browser tests rewrote were restored. |
| Shopify write scripts | Not run. |
| Deployed CloudFront | Pending the UAT deployment recorded below. |

## Launch blockers that remain

P0, even though the pages are in the build: a working contact enquiry, the missing company details, a completed privacy notice, delivery terms, and returns terms. Cookie consent is P0 only where non-essential tracking is enabled. It is not enabled.

P1: newsletter registration, and critical production monitoring. The UAT alarm email is empty.

Lower priority: the interactive shade tool, and further account enhancements.

The Shopify, professional-pricing, payment-enforcement, and two-account launch gates stay open. A development-store checkout is not evidence of production Grow.

## Pre-deployment

The UAT pipeline target is environment `uat`, domain `uat.ikonahair.com`, and basic authentication enabled in the UAT parameter file. The password has not been deployed. Shopify credentials are context variables applied to the UAT Lambda after CloudFormation. They are not part of the build. The production context is not wired to a job.

Indexing was not enabled. Production Shopify was not connected. DNS was not changed. This configuration pass does not deploy, commit, or push.
