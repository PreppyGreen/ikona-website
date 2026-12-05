# Editorial workflow

On 4 December 2026 the accepted customer pages were included in the production build. They render from `content/editorial/published` without the local preview. Technical fixtures and the compatibility drafts stay out of that build. `/shade-match` is included. Inclusion is not approval to deploy or to enable indexing. UAT remains non-indexable. The current readiness report is `docs/READINESS.md`.

Phase 5B is accepted on 3 December 2026 as the local CMS foundation. Nuxt Studio 1.8.2 is installed and its local panel opens. Studio is not fully operational: the document form, Git save, revert, and publish were not demonstrated. Nuxt Content 3.17.0 stores markdown. There is no separate CMS database and no CMS subscription. Phase 5C is visually approved and complete. Phase 5F visually approves Hair Quality, the Length Guide, Extension Methods, Our Story, and Professional Access. `/professionals` is the Vue page, not a second markdown document. Neither phase makes Studio operational.

## What was demonstrated locally

The local development server opens the real Nuxt Studio panel without a GitHub OAuth application. A signed-in local editor sees Content, Media, the new-file action, and the status “Using local filesystem”. The frozen homepage does not mount the panel.

| Capability | Local, no GitHub OAuth | Requires GitHub OAuth and the remote repository |
| --- | --- | --- |
| Open the Studio panel | Yes. `docs/design/review/phase-5b/studio-editor.png` | The production build does not include Studio |
| Create a file name | The new-file row accepts a name. `studio-new-file.png` and `studio-actions.png` | Creating the Git commit does not |
| Edit title, description, and body | Not reached. Opening the collection file navigates to `/editorial/<slug>` | The form and the Git commit both require the deployed editor |
| Edit SEO metadata | Not reached. The page collection schema includes `seo`, and the form was not opened | Same as the form |
| Headings, links, and imagery | Not reached. The Media tab is in the panel. Public files can be listed. A new image is a write to `public/`, which is refused | Media commits require Git |
| Preview inside the IKONA website | The labelled private draft renders through `/preview/editorial/workflow-test`. Studio’s own preview navigates to a route that 404s until a template exists | A Git preview deployment is not configured |
| Save | A direct write to `editorial/private/*.md` is accepted. Studio’s saver does not call it for an excluded draft. A write into the public collection returns 404 | Git save and history require OAuth |
| Revert | Not available. There is no Git history operation locally | Required |

The labelled record is `content/editorial/private/workflow-test.md`. Its title is “Editorial workflow test”. A second file, `content/editorial/studio-technical-test.md`, was placed in the public collection only long enough for Studio to list “Studio Technical Test” beside the IKONA preview (`studio-document.png`). That file was removed. It must not be recreated under `content/editorial/` outside `draft/` or `private/`.

Studio registers `/sw.js`. On the local HTTPS certificate the worker does not install, and Studio shows a SecurityError toast. The panel still opens. This is a limitation of the untrusted local certificate, not a content leak.

## Workflow states

`draft`, `in-review`, `approved`, and `published` are application conventions. They are not enforced by Studio, GitHub, or CircleCI.

What is enforced in this application:

- `content/editorial/draft/**` and `content/editorial/private/**` are excluded from the Nuxt Content collection. An excluded file is absent from the public SQL dump, the content query, and public pages.
- The preview parser accepts only `draft: true` and a known status. The preview page interpolates the body as text. It does not use `v-html`. A `<script>` in the body remains text.
- `publicationTarget` returns `content/editorial/published/<slug>.md` only when the status is `approved`. Nothing calls it. There is no route that copies a file or creates a commit.
- The Studio development route may write only `editorial/private/<file>.md`. A write to `editorial/studio-technical-test.md`, `editorial/published/`, application code, infrastructure, or Shopify data returns 404. Writes to `public/`, media uploads, and the Studio AI routes return 404.
- A file that matches the collection source would be packaged. The write guard exists so Studio cannot create that file through the local editor.

What is not enforced here:

- Studio’s Publish action commits with the signed-in user’s token and does not read these statuses.
- An editor with a Git push permission can still commit a file under the public collection. Preventing that requires GitHub branch protection, a required review, and a path check. None of those is configured in this repository.
- The content-only CircleCI pipeline below is a proposal. It is not implemented and it is not deployed.

## Access

`/_studio`, `/__nuxt_studio`, `/preview/editorial`, and `/api/editorial` are closed unless both of these are true: `NUXT_PUBLIC_ENVIRONMENT` is `local`, and the request host is `localhost` or `127.0.0.1`. A forwarded host is ignored, so a tunnel cannot open the editor. `live`, `uat`, and `production` stay closed even if the allow-list is present. An empty allow-list also closes the editor.

The local session is an HttpOnly cookie signed with the server session key. The sign-in route accepts an allow-listed email only. It is not a password and it is not GitHub OAuth. The cookie name is in the private-response list. A local GET of `/__nuxt_studio/meta` is allowed without that cookie so the panel can read its editor configuration without logging a 404 on the storefront. The response is component metadata, not draft content. The same route stays closed when the environment is not local or the host is not localhost.

The production Nuxt config sets `studio` off, so the Lambda artefact does not register the Studio editor. The editorial routes that remain in the application are still closed by the environment and host checks. Setting the environment to `local` on a deployed host does not open them, because the host is not localhost.

Successful preview and sign-in responses are `private, no-store` and `noindex`. Nitro sets `cache-control: no-cache` on every 404, including an unauthorised preview. The 404 body does not contain the draft.

No editorial secret is placed in public runtime config. The GitHub client secret is not set. The repository owner and name are public repository coordinates, not secrets.

## Development review

The local development server serves the customer routes in `shared/editorial/development.ts` when `import.meta.dev` is true and `NUXT_PUBLIC_ENVIRONMENT` is `local`. The page reads `content/editorial/private/<slug>.md` through `/api/dev/editorial-presentation`. The response is `private, no-store` and `noindex`. Approval notes are removed before the customer page is rendered. Reviewing those pages does not need an editorial session.

Catalogue construction photographs at `/api/editorial/media/<name>` use the same local-development exception. Preview, Studio, and the other `/api/editorial` routes still require `localhost` or `127.0.0.1` and an editorial session. A forwarded host does not open them.

A production build has `import.meta.dev` set to false, so the development reader returns 404 even if the environment were set to `local`. Private markdown is not a Nuxt Content collection source unless the separate authoring flag is on, and that flag is ignored for production, live, and UAT. A production SQL dump therefore does not contain the drafts. Technical fixtures stay on `/preview/editorial/<slug>`. They are not the customer journal.

`/professionals` remains the professional access page. The professional-access draft does not replace it.

## GitHub OAuth configuration

Not created. Do not create the application, store a client secret, push, or deploy as part of this verification. Full Git-backed editing is a UAT acceptance gate.

Studio’s GitHub provider is a GitHub OAuth App, created under GitHub Developer Settings → OAuth Apps. It is not a GitHub App and it is not a personal access token in the browser. Do not set `NUXT_STUDIO_GIT_GITHUB_TOKEN`. That variable is the personal-access-token fallback for a non-GitHub sign-in, and this project does not use it.

A GitHub OAuth App has one authorization callback URL. Local, UAT, and production therefore need separate applications if each environment uses Git-backed editing.

| Environment | Callback URL | Studio |
| --- | --- | --- |
| Local HTTPS | `https://localhost:3000/__nuxt_studio/auth/github` | Filesystem editor. OAuth is not configured |
| Local HTTP, used by Playwright | `http://127.0.0.1:3001/__nuxt_studio/auth/github` | Same local editor. OAuth is not configured |
| UAT | `https://<uat-host>/__nuxt_studio/auth/github` | Not enabled. The production build turns Studio off |
| Production | `https://<production-host>/__nuxt_studio/auth/github` | Not enabled. The production build turns Studio off |

The exact host names are the deployed site origins. They are not invented here.

Studio requests the scopes `user:email` and, because the repository is private, `repo`. `repo` grants repository access to every private repository the user can reach. GitHub’s OAuth scope does not limit writes to `content/editorial/`. The directory limit in this application is the local write guard. On GitHub it has to be branch protection and a review rule, which are not configured.

Environment variables, names only:

- `NUXT_STUDIO_AUTH_GITHUB_CLIENT_ID`
- `NUXT_STUDIO_AUTH_GITHUB_CLIENT_SECRET` — server runtime config only. Never the public config, never the repository, never the browser.
- `NUXT_EDITORIAL_EDITORS` — comma-separated emails. The same list is passed to Studio as the GitHub moderator list. An empty moderator list would allow every authenticated GitHub user, so an empty list must stay closed.
- Do not set `NUXT_STUDIO_AI_API_KEY` or `AI_GATEWAY_API_KEY`. Studio AI is off.

The local allow-list value is a fixture identity for the development machine. It is not a production editor and it is not committed.

Repository access, already declared for the module: provider `github`, owner `PreppyGreen`, repository `ikona-website`, branch `main`, private. Editors need write access to that repository. Publication through Studio commits onto the configured branch with the user’s token. It does not wait for `approved`. Protecting `main`, requiring a review, and rejecting commits outside the editorial paths are GitHub and CircleCI settings. They are outstanding.

Secret storage:

- Local: `.env`, gitignored. Do not copy secrets into `.env.example`.
- UAT and production: the Lambda environment or the CircleCI context that already supplies server configuration. Not a source file and not a public build asset.

Local development keeps the module so the panel can be reviewed. UAT and production builds set `studio` off until an approved OAuth application exists. `NUXT_PUBLIC_ENVIRONMENT` is `uat` or `live` on those deployments. Indexing stays off.

## Phase 5C templates

Visually approved on 3 December 2026. The public collection includes only `editorial/published/**/*.md`. It still excludes `editorial/draft/**` and `editorial/private/**`. No file is published. The schema covers a page, a guide, an article, a category, an FAQ, and the journal landing kind. Each record can carry a title, slug, introduction, description, body, hero frame, alternative text, SEO title and description, an Open Graph frame, related guides and articles, related Shopify handles, publication and modification dates, and the workflow status.

The reusable layout is `EditorialDocument`. It uses the existing ivory canvas, burgundy and champagne chrome, Cormorant Garamond headings, and Montserrat body type. It provides the heading and introduction, hero, rich text, an image-and-text band, a gallery, related articles, related shop links, a call to action, the FAQ accordion, breadcrumbs, and article metadata. Journal cards use `IkonaArticleCard`. Rich text is a small block parser. It drops any line containing `<` or `>`, and it allows a link only for an already published storefront path or an `https` URL. `javascript:` and `data:` links are rejected. There is no `v-html`.

Private fixtures render on the authenticated preview:

| Template | Fixture | Preview |
| --- | --- | --- |
| Brand page | `page-brand` | `/preview/editorial/page-brand` |
| Guide | `guide-methods` | `/preview/editorial/guide-methods` |
| Journal landing | `journal-landing` | `/preview/editorial/journal-landing` |
| Journal article | `article-technical` | `/preview/editorial/article-technical` |
| Journal category | `category-technical` | `/preview/editorial/category-technical` |
| Customer care | `faq-care` | `/preview/editorial/faq-care` |

Screenshots at 320, 390, 768, and 1440 pixels are in `docs/design/review/phase-5c/`. Each fixture has one H1, no selling price, and the caption “Technical fixture. Not published commercial copy.” The FAQ accordion opens from the keyboard. Horizontal overflow was 0 at each width. The photographs are the existing development frames. They are not approved commercial photography.

`/journal`, `/journal/<slug>`, `/journal/category/<slug>`, `/guides/<slug>`, `/stories/<slug>`, and `/faq` use the same template only after a collection record has `draft: false` and `status: published`. With no published file, each route returns 404 and the body does not contain a fixture. Header and footer links are unchanged. There is no sitemap entry for these routes. A published page would still send `noindex, nofollow` until a later publication approval. Phase 5F does not enable indexing. A canonical URL is emitted only when the status is `published`, so the draft previews do not emit one. Preview responses stay `private, no-store`.

The states remain conventions. `publicationTarget` is still not called. Approval is not enforced.

## Phase 5C.1 refinements

Included in the approved Phase 5C. The shared components remain. Each kind now has its own composition. The brand page uses a landscape hero, an image-and-text band, a gallery, and a call to action. The guide uses a compact hero, a contents list, a comparison table, numbered steps, and captions, inside a 72 character measure. The journal landing uses a featured article and a card grid, with no large decorative hero. Layouts with 1, 3, 6, and 9 private articles are in `docs/design/review/phase-5c/journal-1-*`, `journal-3-*`, `journal-6-*`, and `journal-*`. The article uses the landscape hero, the same measure, a reading time, published and updated dates, a caption, and related reading. The long fixture is about 1,500 words. The category uses a compact image and the card grid. Customer care has no hero, grouped disclosures, and a call to action to the shop. Draft status and the technical-fixture caption render only on the private preview.

The shop heading is “Discover the collection”. Product and collection names come from the catalogue titles. The page does not mention Shopify. Prices remain on the product pages. The first discovery image is not lazy-loaded. The earlier missing category card image was a lazy-loaded image that had not been fetched when the screenshot was taken. The new category screenshots include it. Unpublished routes are still not header or footer links. Screenshots were taken after the images had loaded. The service-worker card was removed from the capture only. It is still raised by the development server.

## Authoring environment

Nuxt Content 3.17 sets `private: true` only for the collection named `info`. Every other collection is written to `.output/public/__nuxt_content/<name>/sql_dump.txt` during a production build. A draft collection in the storefront build would become a public asset. That is why the storefront source stays `editorial/published/**/*.md` and keeps excluding `editorial/draft/**` and `editorial/private/**`.

`NUXT_EDITORIAL_AUTHORING=true` adds `editorial/private/**/*.md` as a second source. The flag is ignored when `NODE_ENV` is `production` or `NUXT_PUBLIC_ENVIRONMENT` is `production`, `live`, or `uat`. It is a separate local process, with `NUXT_IGNORE_LOCK=1` and its own `IKONA_CONTENT_DATABASE`. On 3 December 2026 that process parsed 16 private files. The storefront database still had no editorial rows. An unauthenticated request to `/__nuxt_content/editorial/query` returned 404 and did not contain a fixture title. `/journal` on that process also returned 404.

Studio edits a file only when the file belongs to a collection. The authoring process is the supported place for that. The document form was still not demonstrated: the panel’s shadow text did not list the fixture titles in this check. Git-backed save, history, revert, review, and publish still require the GitHub OAuth application. No application was created. Publication remains a convention until branch protection and the content-only CircleCI workflow exist. A second AWS stack for authoring is not required for the local process and was not created. A deployed authoring build would package whatever its collection includes, so it must not be the public storefront origin.

## Service worker

Studio calls `navigator.serviceWorker.register('/sw.js?v0.0.5')` and does not catch the promise. The worker serves unpublished media previews from IndexedDB. Chrome rejects the registration on `https://localhost:3000` with:

`SecurityError: Failed to register a ServiceWorker for scope ('https://localhost:3000/') with script ('https://localhost:3000/sw.js?v0.0.5'): An SSL certificate error occurred when fetching the script.`

The certificate is the local mkcert certificate. A strict TLS fetch of `/sw.js` fails. Playwright’s certificate bypass loads the document and does not apply to the service-worker script fetch. Nuxt then shows the rejection in `nuxt-error-overlay`. The same `register()` call on `http://127.0.0.1:3020` reached the `installing` state, because that origin is a secure context without a certificate. Production TLS, the content-security policy, and the editorial session were not changed. The production build still disables Studio. Trusting the existing mkcert authority in the local browser, or using the HTTP authoring process on `127.0.0.1`, is the resolution. Hiding the overlay is not.

## Branch protection and content validation

Not configured. The intended GitHub controls are a protected `main` branch, a required pull-request review, and a path restriction so an editor cannot commit application code, infrastructure, or Shopify data. The application write guard covers only the local Studio route. It does not constrain a Git push.

Not implemented and not deployed. The intended CircleCI workflow runs only when the changed files are under `content/editorial/published/` and approved editorial media. It builds the existing Nitro `aws-lambda` artefact and deploys that artefact through the current UAT path after the normal approval. It does not change infrastructure templates, DNS, Shopify, or application code. A change outside those content paths keeps the existing application-and-infrastructure approval. The production index switch stays off.

## UAT acceptance gates

These have not passed:

- GitHub OAuth sign-in, save, history, revert, and publish against `PreppyGreen/ikona-website`.
- The Studio form for title, description, body, SEO, headings, links, and imagery. The IKONA templates now exist. Studio does not list the private fixtures, so the form was still not opened.
- GitHub branch protection, required reviews, and a path restriction that stops an editor committing application code, infrastructure, or Shopify data.
- The content-only CircleCI pipeline.
- Confirmation that a trusted certificate lets Studio’s service worker install. The local untrusted certificate does not.

## Verification results

Phase 5B: ESLint and `nuxt typecheck` passed. Vitest passed 197 tests. Playwright passed 18 tests, including the retail journey under the parallel run. The production build processed 0 content files. The public SQL dump does not contain the private test sentence, the fixture sentence, or the temporary Studio file name. `/_studio` returns 404 with `private, no-store` because the production build does not register Studio. Nitro stays on `aws-lambda` with streaming off. The client bundle was 5.08 MB and Nitro was 2.35 MB. `vite-plugin-nuxt-component-meta` still runs during the build.

Phase 5C, visually approved: ESLint and `nuxt typecheck` passed. Vitest passed 200 tests. Playwright passed 18 tests. A later full run lost the checkout announcement assertion because the browser had already left for the development-store password page; that test passed on its own in 5.1 seconds. The production build processed 0 content files. The decoded public SQL dump contains the empty editorial table and no fixture sentence, fixture title, or editorial identity. Public assets do not contain those strings. `/_studio`, `/journal`, `/faq`, `/guides/guide-methods`, `/stories/page-brand`, and the preview route return 404 from the Lambda handler, with `private, no-store`, and the body does not contain a fixture. The compatibility probe returns 404 when the environment is `production`. Nitro stays on `aws-lambda` with streaming off. The client bundle is 5.10 MB (3.85 MB gzip) and Nitro is 2.42 MB.

Phase 5C.1, included in the approval: ESLint and `nuxt typecheck` passed. Vitest passed 200 tests. Playwright passed 18 tests after the checkout announcement was held until the assertion, and the basket quantity assertion waited for the basket response. The storefront production build processed 0 content files. The decoded dump has no editorial inserts and the public assets do not contain the fixture titles. An isolated build, removed afterwards, processed 1 published file and rendered `/journal/isolated-technical` with the fixture sentence, no draft label, and no technical-fixture caption. An unauthorised preview returns 404. Development and UAT remain `noindex`. Nitro stays on `aws-lambda` with streaming off. The client bundle is 5.11 MB (3.85 MB gzip) and Nitro is 2.44 MB.

Phase 5D remains private. Ten drafts cover Our story, hair quality, methods, length, colour, hair care, customer-care questions, delivery and returns, contact, and professional access. They are listed in `docs/content/phase-5d.md`. Phase 5F visually approves five of those pages and the public `/professionals` page. The screenshots in `docs/design/review/phase-5f/` are the baseline. The drafts are not published and they are not linked from the storefront. `/professionals` remains the only public professional page. Approval notes stay in the private review experience. Studio was not extended.

Phase 5C close-out, 3 December 2026: the revised journal and brand screenshots were visually approved. No further visual change was made. The production build processed 0 content files. Nitro stays on `aws-lambda` with streaming off. The client bundle is 5.12 MB (3.85 MB gzip) and Nitro is 2.44 MB. The public SQL dump has no editorial inserts. The production client does not contain the error overlay or the development onboard control. With the environment set to production, `/journal`, the article, guide, story, and FAQ routes, the preview, `/_studio`, `/sitemap.xml`, and `/robots.txt` return 404 and do not contain a fixture. The homepage is `noindex, nofollow`. Dedicated Playwright coverage in `tests/e2e/editorial.spec.ts` passed: category navigation, private article links, unpublished routes, and the phone, tablet, and desktop layouts. Workstream 5D has not started.

## Retail journey check

`tests/e2e/acceptance.spec.ts` reached the product and went back before `[data-product-ready="true"]` existed. That marker is rendered only after the catalogue request leaves `pending` and the purchase component mounts. Under the parallel suite the forward navigation then waited out the default five seconds while the shared development server and Shopify were still answering. The same file passed on its own. The test now waits for the marker on the first visit, before going back. It does not add a sleep, a retry, or a longer timeout.
