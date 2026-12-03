# Editorial workflow

Phase 5B is accepted on 3 December 2026 as the local CMS foundation. Nuxt Studio 1.8.2 is installed and its local panel opens. Studio is not fully operational: the document form, Git save, revert, and publish were not demonstrated. Nuxt Content 3.17.0 stores markdown. There is no separate CMS database and no CMS subscription. Phase 5C has not started.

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

## Content-only deployment

Not implemented and not deployed. The proposed pipeline is a CircleCI workflow that runs only when the changed files are under `content/editorial/published/` and approved editorial media. It builds the existing Nitro `aws-lambda` artefact and deploys that artefact through the current UAT path after the normal approval. It does not change infrastructure templates, DNS, Shopify, or application code. A change outside those content paths keeps the existing application-and-infrastructure approval. The production index switch stays off.

## UAT acceptance gates

These have not passed:

- GitHub OAuth sign-in, save, history, revert, and publish against `PreppyGreen/ikona-website`.
- The Studio form for title, description, body, SEO, headings, links, and imagery, including a preview that stays on an IKONA template instead of a 404.
- GitHub branch protection, required reviews, and a path restriction that stops an editor committing application code, infrastructure, or Shopify data.
- The content-only CircleCI pipeline.
- Confirmation that a trusted certificate lets Studio’s service worker install. The local untrusted certificate does not.

## Verification results

ESLint and `nuxt typecheck` passed. Vitest passed 197 tests. Playwright passed 18 tests, including the retail journey under the parallel run. The production build processed 0 content files. The public SQL dump does not contain the private test sentence, the fixture sentence, or the temporary Studio file name. `/_studio` returns 404 with `private, no-store` because the production build does not register Studio. Nitro stays on `aws-lambda` with streaming off. The client bundle is 5.08 MB and Nitro is 2.35 MB. `vite-plugin-nuxt-component-meta` still runs during the build.

## Retail journey check

`tests/e2e/acceptance.spec.ts` reached the product and went back before `[data-product-ready="true"]` existed. That marker is rendered only after the catalogue request leaves `pending` and the purchase component mounts. Under the parallel suite the forward navigation then waited out the default five seconds while the shared development server and Shopify were still answering. The same file passed on its own. The test now waits for the marker on the first visit, before going back. It does not add a sleep, a retry, or a longer timeout.
