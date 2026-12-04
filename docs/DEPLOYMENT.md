# Deployment and rollback

This document is the setup guide for the UAT pipeline. It does not deploy anything. Production deployment is not enabled. The pipeline has no production workflow, and `scripts/prepare-deploy-overrides.py` accepts only `uat`.

A push runs the `verify` workflow: tests, infrastructure validation, and a UAT production build. It does not deploy. The `deploy_uat` parameter defaults to `false`. The `deploy-uat` workflow runs only when that parameter is `true`. That workflow repeats the checks, stops for the `hold-uat` approval, and only then deploys. There is no `deploy_live` parameter.

The UAT deploy job and the hostname check use the CircleCI context `ikona-uat`. The hostname check needs the UAT password and does not deploy or call AWS. `test` and `build-uat` do not receive the context. The name reserved for a future production context is `ikona-production`. Do not create that context, and do not put production Shopify credentials in `ikona-uat`.

UAT basic authentication is enabled for `uat.ikonahair.com` only. The username and password stay in `ikona-uat`. They are not written into git, the production build, or the deployment log. The build job refuses to run when those variables are present. `NUXT_PUBLIC_INDEX_LIVE` stays unset. The build job also refuses to run if that switch is `true` or if a Shopify secret is present in the build environment. Shopify credentials are applied to the UAT Lambda after the stack update. They are not written into the build. The live parameter file keeps basic authentication `false`, and the website template rejects `EnableBasicAuth` `true` unless the stack is `uat` and the domain is `uat.ikonahair.com`.

## What the pipeline does

These steps are automatic once the project, context, and AWS role exist.

| Step | Workflow | What it does |
| --- | --- | --- |
| `test` | Every pipeline | Installs dependencies, caches `node_modules` and Playwright, runs ESLint, type checking, unit tests, Playwright, and `npm run validate:infra`. |
| `build-uat` | Every pipeline, after `test` | Builds with `NUXT_PUBLIC_ENVIRONMENT=uat` and `NUXT_PUBLIC_SITE_URL=https://uat.ikonahair.com`. Installs with `npm ci --include=dev` because `NODE_ENV=production` would otherwise omit `@nuxt/eslint` before `nuxt prepare`. Runs the Lambda invoke check. Stores `robots.txt` as an artefact and passes `.output` to the deploy job. |
| `hold-uat` | Only `deploy_uat` | Manual approval. Nothing is deployed before this. |
| `deploy-uat` | After approval, context `ikona-uat` | Assumes `uat-ikona-website-deploy` with CircleCI OIDC token V3. Deploys `uat-ikona-website` in eu-west-2. Syncs `.output/public` to the UAT assets bucket. Invalidates CloudFront. Applies the development-store Shopify settings to the Lambda. Checks search protection on the CloudFront domain. |
| `check-uat-hostname` | Only `check_uat_hostname` | Reads `https://uat.ikonahair.com` with the UAT password from `ikona-uat`. No AWS credentials are used. |

`test` or `build-uat` failing stops the workflow before the approval. The deploy job is not available until the approval.

The website template does not create DNS records. The first deployment checks the CloudFront domain. `uat.ikonahair.com` is checked in that same job only when it already resolves. If it does not resolve, the job stays green after the CloudFront check and prints the distribution domain. Add the CNAME only after that domain is known, then trigger a pipeline with `check_uat_hostname` set to `true`. That check does not deploy. A normal push sets neither parameter.

## Manual setup

Complete these steps before the first UAT deployment. Do not run the deploy from a workstation.

### 1. Connect the GitHub repository

1. Sign in to CircleCI with the GitHub account that can see `PreppyGreen/ikona-website`.
2. In Organisation Settings, Overview, copy the organisation ID. It is a UUID.
3. Set up the project from the GitHub repository. Use the `.circleci/config.yml` in the repository. Do not add a sample configuration.
4. In Project Settings, Overview, copy the project ID. It is a UUID.
5. Leave the pipeline parameter `deploy_uat` unset. A normal push must stay on the verify workflow.
6. Do not enable "Pass secrets to builds from forked pull requests".

The UAT role trusts only this repository, the `uat` branch, and this CircleCI project. A pipeline on another branch cannot assume the role until `DeployBranch` in the bootstrap template is changed and the stack is updated. That change is a separate approval.

### 2. Create the `ikona-uat` context

1. In Organisation Settings, Contexts, create a context named exactly `ikona-uat`.
2. Restrict the context to the `ikona-website` project if the organisation allows a context restriction.
3. Add the variables in the table below. Do not put these values in git, in `.env.example`, or in the build job.
4. Do not create `ikona-production`.

`CIRCLE_OIDC_TOKEN_V3` is supplied by CircleCI to the job. Do not store it as a context variable.

### 3. Context variables

The names are the ones the deploy scripts and the Nuxt runtime already read.

| Variable | Purpose | Example or format | Sensitive | Where to get it | Required |
| --- | --- | --- | --- | --- | --- |
| `AWS_ROLE_ARN` | Role assumed with OIDC. The job accepts only `role/uat-ikona-website-deploy`. | `arn:aws:iam::123456789012:role/uat-ikona-website-deploy` | No | Output `DeployRoleArn` from `infrastructure/templates/circleci-oidc.yaml` | Yes |
| `IKONA_SAM_ARTIFACT_BUCKET` | Private bucket SAM uses for the Lambda package. | `uat-ikona-website-deploy-123456789012` | No | Output `ArtifactBucketName` from the same bootstrap stack | Yes |
| `IKONA_CERTIFICATE_ARN` | CloudFront certificate in us-east-1. The placeholder in `infrastructure/parameters/uat.json` is never applied. | `arn:aws:acm:us-east-1:123456789012:certificate/uuid` | No | Output `CertificateArn` from `infrastructure/templates/certificate.yaml` after that stack is approved | Yes for the first stack. Later deploys keep the previous value if this is empty. |
| `IKONA_ORIGIN_SECRET` | Shared CloudFront and Lambda origin header. An empty value makes every request fail the origin check. | One line from `openssl rand -base64 32` | Yes | Generate it locally. Store it only in this context. | Yes for the first stack. Later deploys keep the previous value if this is empty. |
| `IKONA_ORIGIN_SECRET_PREVIOUS` | Previous origin header, accepted only during rotation. | The previous secret, or empty | Yes | The value `IKONA_ORIGIN_SECRET` had before rotation | No |
| `NUXT_SHOPIFY_STORE_DOMAIN` | Store the UAT Lambda calls. Any other domain is refused. | `ikona-development.myshopify.com` | No | Shopify admin for the development store. The same name is in `.env.example`. | Yes |
| `NUXT_SHOPIFY_STOREFRONT_PRIVATE_TOKEN` | Storefront API token for catalogue, basket, and checkout handover. | Shopify private access token | Yes | Shopify Dev Dashboard, development app, Storefront API | Yes |
| `NUXT_SHOPIFY_ADMIN_CLIENT_ID` | Admin API client id for the development app. | Shopify client id | Yes | Shopify Dev Dashboard, development app | Yes |
| `NUXT_SHOPIFY_ADMIN_CLIENT_SECRET` | Admin API client secret. | Shopify client secret | Yes | Shopify Dev Dashboard, development app | Yes |
| `NUXT_SHOPIFY_CUSTOMER_CLIENT_ID` | Customer Account API client id. | Shopify customer client id | Yes | Shopify customer account settings for the development store | Yes |
| `NUXT_SHOPIFY_SESSION_KEY` | Encrypts the customer session cookie. At least 32 characters. | One line from `openssl rand -base64 32` | Yes | Generate it locally. It is not a Shopify credential. | Yes |
| `NUXT_SHOPIFY_TAXES_INCLUDED` | Must agree with the development shop. The server shows “Including VAT” only when this is `true` and Admin agrees. | `true` | No | Shopify Admin shop settings. A read on 30 November 2026 returned `taxesIncluded: true`. | Yes |
| `NUXT_SHOPIFY_LIVE_WRITE` | Allows basket changes on the development store only. The apply script refuses any other value. | `true` | No | This repository. Leave it unset on any future production context until writes are approved. | Yes |
| `IKONA_BASIC_AUTH_USERNAME` | Shared UAT username. It must be printable ASCII, without a colon or whitespace. | `ikona-uat` | Yes | Choose it locally. Store it only in this context. | Yes |
| `IKONA_BASIC_AUTH_PASSWORD` | Shared UAT password. One line, at least 16 characters, no surrounding space. | One line from `openssl rand -base64 24` | Yes | Generate it locally. Store it only in this context. | Yes |

Do not add `IKONA_BASIC_AUTH_TOKEN`. The deploy script base64-encodes the username and password into the CloudFormation parameter `BasicAuthToken` and does not print the result. Do not add `NUXT_PUBLIC_INDEX_LIVE`. Indexing stays off. Do not add `NUXT_PUBLIC_ENVIRONMENT` or `NUXT_PUBLIC_SITE_URL` to the context. The stack sets those to `uat` and `https://uat.ikonahair.com`.

These names exist for local catalogue checks and are not read by the UAT deploy: `NUXT_SHOPIFY_PRODUCT_HANDLE`, `NUXT_SHOPIFY_COLLECTION_HANDLE`, `NUXT_SHOPIFY_METAFIELD_IDENTIFIERS`, and `NUXT_SHOPIFY_VARIANT_ID`. Leave them out of the context.

`NUXT_STUDIO_AUTH_GITHUB_CLIENT_ID`, `NUXT_STUDIO_AUTH_GITHUB_CLIENT_SECRET`, and `NUXT_EDITORIAL_EDITORS` stay off UAT. Studio is not part of this deployment.

The website template does not use Secrets Manager or Parameter Store. Runtime secrets stay in the CircleCI context and are written to the Lambda environment by `scripts/apply-shopify-runtime.py` after CloudFormation finishes. They are not present while `npm run build` runs. A later move to Secrets Manager would be a separate template change.

### 4. Configure AWS OIDC

The bootstrap template is `infrastructure/templates/circleci-oidc.yaml`. It creates:

- The account OIDC provider `https://oidc.circleci.com/org/<organisation-id>`, unless one already exists.
- The role `uat-ikona-website-deploy`.
- The private artefact bucket `uat-ikona-website-deploy-<account-id>`.

It does not create access keys, a production role, the website stack, or DNS.

The role trust policy allows `sts:AssumeRoleWithWebIdentity` only when all of these are true:

- The token audience is the CircleCI organisation ID.
- `oidc.circleci.com/project-id` is this CircleCI project. This is the only CircleCI-specific claim AWS STS can evaluate.
- The V3 `sub` claim checks out `github.com/PreppyGreen/ikona-website` on `refs/heads/uat`, and the pipeline configuration comes from that same repository and branch.

AWS does not supply `oidc.circleci.com/ssh-rerun` to `AssumeRoleWithWebIdentity`. A trust-policy condition on that claim denies every assume. The deploy job reads that claim from the token payload and refuses an SSH rerun before calling AWS. It does not print the token.

The deploy job sends `$CIRCLE_OIDC_TOKEN_V3`. The session lasts one hour, which matches the role’s maximum.

Apply the bootstrap only after approval. From a workstation that may manage IAM, in eu-west-2 is not required for IAM, but the artefact bucket is created in the region you pass. Use eu-west-2 so the bucket sits with the website stack.

```bash
sam deploy \
  --profile ikona \
  --template-file infrastructure/templates/circleci-oidc.yaml \
  --stack-name uat-ikona-circleci-oidc \
  --region eu-west-2 \
  --capabilities CAPABILITY_NAMED_IAM \
  --parameter-overrides \
    CircleCiOrgId=<organisation-uuid> \
    CircleCiProjectId=<project-uuid> \
    GitHubRepository=PreppyGreen/ikona-website \
    DeployBranch=uat \
    CreateOidcProvider=true \
  --no-execute-changeset
```

Inspect the changeset. Execute it only if it creates the UAT role and the artefact bucket. If the account already has the CircleCI provider, set `CreateOidcProvider=false` and `ExistingOidcProviderArn` to that provider’s ARN, then review the changeset again.

Copy `DeployRoleArn` into `AWS_ROLE_ARN` and `ArtifactBucketName` into `IKONA_SAM_ARTIFACT_BUCKET`.

The role can update only CloudFormation stack `uat-ikona-website` in eu-west-2. It can change IAM role `uat-ikona-website-NuxtFunctionRole-*`, and it can attach only `AWSLambdaBasicExecutionRole` to that role. `iam:PassRole` is allowed only to `lambda.amazonaws.com` for that same role. The role cannot change itself, create users, or create access keys. It has no permission on stack `live-ikona-website`.

CloudFront distributions can be created only when the request is tagged `Environment=uat` and `Project=ikona-website`. The website template sets those tags. Updates and invalidations require the same tags on the distribution. Anything tagged `Environment=live` or `production`, or tagged with another project, is denied. An untagged distribution, including the existing signup distribution if it has no such tag, cannot be updated or deleted. The role has no `cloudfront:DeleteDistribution`.

The role may create, publish, update, and delete one CloudFront function, `uat-ikona-basic-auth`. It cannot name or delete any other function. That function is the UAT viewer-request gate. The website template does not create it for a live stack. If the bootstrap stack was applied before this permission existed, update that stack and review the changeset before the website deploy. The website deploy cannot publish the function until the role has this permission.

These CloudFront permissions remain wildcards because cache policies, origin request policies, response headers policies, and origin access controls are addressed by generated IDs and cannot be tagged in the website template:

| Action | Residual risk |
| --- | --- |
| Create and update cache policies, origin request policies, response headers policies, and origin access controls | The role could change another policy of that type in the account. It cannot delete one. The pipeline only manages policies named `uat-ikona-*`. |
| `cloudformation:ValidateTemplate` and `GetTemplateSummary` on `*` | Read-only. They do not change a stack. |
| `logs:PutResourcePolicy`, `DeleteResourcePolicy`, and `DescribeResourcePolicies` on `*` | CloudWatch does not scope these calls to a log group. The website template writes one policy, `uat-ikona-http-api-logs`, for the UAT API log group. A tampered job could write a different resource policy. |
| `apigateway:GET`, `POST`, `PUT`, and `PATCH` on HTTP APIs in eu-west-2 | Route and integration calls do not reliably carry the parent API’s tags, so a tag condition would stop the UAT API from being created. Delete is allowed only when the API is tagged `Environment=uat` and `Project=ikona-website`. Any API tagged `live` or `production` is denied. An untagged API in eu-west-2 could still be changed, but not deleted. |
| `s3` on `uat-ikona-website-*` | Name prefix only. A bucket outside that prefix, including the signup site, is not included. |

S3 permissions cover the artefact bucket and the generated UAT website buckets. They do not include a bucket that does not start with `uat-ikona-website-`.

### 5. Certificate and Shopify

The website stack needs an ACM certificate in us-east-1 for `uat.ikonahair.com`. `infrastructure/templates/certificate.yaml` requests it and does not write DNS. Deploy that stack only when the DNS validation CNAMEs are approved. Put the resulting ARN in `IKONA_CERTIFICATE_ARN`.

Confirm the Shopify values are for `ikona-development.myshopify.com`. Do not use the production shop. `NUXT_SHOPIFY_LIVE_WRITE=true` is limited by the application to that development domain.

`infrastructure/parameters/uat.json` keeps the placeholder certificate and an empty origin secret. The deploy script does not apply either one over an existing stack. `EnableBasicAuth` is `true`. The token in that file stays empty. The script refuses the deploy when the username or password is missing, and it refuses a UAT parameter file that turns basic authentication off. `infrastructure/parameters/live.json` keeps `EnableBasicAuth` `false`. The deploy script does not accept `live`.

### 6. Order of the first deployment

Do these in order. Do not point `uat.ikonahair.com` at CloudFront before the distribution exists, and do not expect the hostname check to pass before the CNAME exists.

1. Apply `circleci-oidc.yaml` and put its outputs in `ikona-uat`.
2. Apply `certificate.yaml` in us-east-1. Add only the ACM validation CNAMEs when that DNS change is approved. Wait until the certificate status is Issued. Put that ARN in `IKONA_CERTIFICATE_ARN`.
3. Generate `IKONA_ORIGIN_SECRET`, `NUXT_SHOPIFY_SESSION_KEY`, `IKONA_BASIC_AUTH_USERNAME`, and `IKONA_BASIC_AUTH_PASSWORD`. Add the Shopify development-store values. Leave `NUXT_PUBLIC_INDEX_LIVE` unset.
4. Trigger the pipeline on branch `uat` with only `deploy_uat` set to `true`.
5. Wait until `test` and `build-uat` are green. The verify run for `db886a6` is not green. See the blocker below. Do not approve `hold-uat` while `test` is failing.
6. Approve `hold-uat`. CloudFormation creates the distribution with the alias `uat.ikonahair.com` and the issued certificate. DNS for that alias is not required for creation.
7. The job checks the password gate and search protection on the `*.cloudfront.net` domain and prints that domain. If `uat.ikonahair.com` does not resolve, this is not a failure.
8. When the CNAME is approved, point `uat.ikonahair.com` at the printed distribution domain. This repository does not write that record.
9. Trigger a pipeline with only `check_uat_hostname` set to `true`. It repeats the password and search check on `https://uat.ikonahair.com` and does not deploy.

### 7. Trigger the UAT pipeline

After the context and the role are in place, trigger a pipeline on the `uat` branch with `deploy_uat` set to `true` and `check_uat_hostname` left false.

In the CircleCI UI, use Trigger Pipeline and set `deploy_uat` to `true`. Leave `check_uat_hostname` false.

Or, with a CircleCI personal token that is not stored in the repository:

```bash
curl --request POST \
  --url https://circleci.com/api/v2/project/gh/PreppyGreen/ikona-website/pipeline \
  --header "Circle-Token: $CIRCLE_TOKEN" \
  --header "Content-Type: application/json" \
  --data '{"branch":"uat","parameters":{"deploy_uat":true}}'
```

### 8. Approve and verify

1. Wait until `test` and `build-uat` are green. If either fails, do not approve `hold-uat`.
2. Open the stored `robots.txt` artefact and confirm it is `User-agent: *` and `Disallow: /`, with no sitemap.
3. Approve `hold-uat`.
4. The deploy job then updates `uat-ikona-website`, syncs the static files, invalidates CloudFront, and runs `scripts/verify-uat-release.mjs` against the CloudFront domain. The script sends the UAT username and password only in the `Authorization` header. It does not print them.
5. That check must show HTTP 401, `WWW-Authenticate: Basic realm="IKONA UAT"`, `Cache-Control` containing `no-store`, and `X-Robots-Tag: noindex, nofollow, noarchive` for an unauthenticated request and for an incorrect password. It checks `/`, `/favicon.svg`, `/api/basket`, `/account/callback`, and `/basket`. With the configured password it must show HTTP 200 for `/robots.txt`, `Disallow: /`, no sitemap, and no basic-authentication challenge on that file. Customer HTML must return 200 with `noindex, nofollow, noarchive` in the document and in `X-Robots-Tag`, and no UAT or CloudFront canonical or Open Graph URL. `/favicon.svg` must return 200. `/api/basket` and `/account/callback` must get past the gate. The closed routes must return 404: `/shade-match`, `/preview/editorial/held`, `/_studio`, `/dev/design-system`, `/search`, `/sitemap.xml`, and `/editorial/private`.
6. After the CNAME exists, the `check_uat_hostname` pipeline repeats that check on `https://uat.ikonahair.com`. Trigger it with only that parameter set to `true`. The job uses `ikona-uat` for the password and does not deploy.

The customer routes in the check are the homepage, shop, collection, product, about, hair quality, colour guide, length guide, extension methods, hair care guide, journal and both articles, professional access, contact, FAQ, delivery and returns, privacy, terms, cookie policy, basket, and account. `/stories/our-story` must redirect to `/about`.

The script does not sign in to Shopify, place an order, or submit a payment. Basket and checkout behaviour on the deployed site still need a manual pass after this check is green. Use the development store only. A browser that has accepted the UAT password sends it on later requests to `uat.ikonahair.com`, including the return from Shopify to `/account/callback`. Checkout opens on Shopify's own host, so the UAT password is not sent there.

## Basic authentication

The gate is the existing CloudFront function `uat-ikona-basic-auth`, associated with the default behaviour and with the page, static, account, basket, search, preview, and API behaviours. It runs on viewer request, before the cache. `/robots.txt` has no function association, and the function also returns that path without a challenge if it is ever invoked for it. `public/robots.txt` remains `User-agent: *` and `Disallow: /`, with no sitemap.

A request without a matching `Authorization: Basic` credential receives HTTP 401, `WWW-Authenticate: Basic realm="IKONA UAT"`, `Cache-Control: private, no-store`, and `X-Robots-Tag: noindex, nofollow, noarchive`. A matching credential is removed from the request before CloudFront continues, so the shared password is not sent to Lambda or S3. The public, private, and callback origin policies do not forward `Authorization`. Customer pages, the basket, and the account callback use cookies and the callback query keys. Those are forwarded. Shopify customer sign-in, the basket, and checkout handover do not need the `Authorization` header.

The professional desk does. Its browser calls set `Authorization: Bearer`. A browser can send only one `Authorization` value, so that call replaces the UAT password and CloudFront returns 401. The private origin policy would also drop a bearer token before Lambda. The embedded desk in Shopify Admin is therefore not usable through this UAT gate. Customer checkout is unaffected because the handover is a navigation to Shopify.

Direct calls to the HTTP API do not pass the viewer-request function. `NUXT_ORIGIN_VERIFY` is `true`, and the origin secret is empty in git. CloudFront adds `x-ikona-origin-secret` on the application origin. A viewer cannot replace that header. API Gateway requests without it fail closed. The assets bucket is private and accepts reads only from this distribution. The UAT password is not an alternative origin secret.

The same template cannot enable the gate for `ikonahair.com` or for `EnvironmentName` `live`. `live.json` keeps the switch false. The pipeline has no live workflow and no permission to update a distribution tagged live or production.

## Rollback

To return the application to the previous build, rerun `sam deploy` of that build’s `.output` to stack `uat-ikona-website` with the same parameter rules. Do not delete the stack. Hashed files left in the assets bucket can stay. Invalidate CloudFront after the rollback.

A failed hostname check does not by itself restore the previous Lambda. If the new deployment is wrong, deploy the previous artefact again. Do not delete the signup site or change the apex record as part of a UAT rollback.

Origin-secret rotation is the existing two-step change: set `IKONA_ORIGIN_SECRET_PREVIOUS` to the current secret, set `IKONA_ORIGIN_SECRET` to the new secret, deploy, confirm traffic, then clear the previous value.

## Verify blocker on commit db886a6

CircleCI job 3 for `db886a6` failed in `npm run test:e2e`. Lint, type checking, and unit tests passed. Playwright ran 26 tests: 9 passed, 16 failed, and 1 was flaky.

The job has no `.env` and no Shopify credentials. Catalogue pages rendered no product cards, and `[data-product-ready="true"]` never appeared. `/api/account` and the professional desk returned 503 instead of 401. The private preview tests tried to read `.env` for `NUXT_EDITORIAL_EDITORS` and failed with `ENOENT`. One public editorial check also exceeded 30 seconds while several Playwright workers shared the development server, and the homepage test recorded a browser 404.

The development server loads Nuxt Studio only when local editors are configured, so CircleCI does not request `/__nuxt_studio`. The storefront advertises `/favicon.svg`. Catalogue, basket, checkout, and product journeys are skipped when the development-store credentials are absent. A guest account or desk call expects 503 in that job and 401 when the store is configured. Private editorial preview is skipped when `NUXT_EDITORIAL_EDITORS` is absent. CircleCI runs Playwright with one worker. Do not attach `ikona-uat` to `test` or `build-uat`. Run `npm run test:e2e` locally, where `.env` is present, before approving `hold-uat`. The skipped journeys are not covered by the CircleCI job.

## What stays manual

- Creating the CircleCI project, the `ikona-uat` context, and its variables, including the UAT username and password.
- Updating `circleci-oidc.yaml` so the role can publish `uat-ikona-basic-auth`, then applying `certificate.yaml`.
- DNS validation CNAMEs and the `uat.ikonahair.com` alias. The templates do not write them.
- The first approval of `hold-uat`.
- A signed-in basket and checkout pass on the development store, without a real payment.
- Production. The context `ikona-production` is a reserved name only.

`infrastructure/templates/cloudfront-alarms.yaml` stays a separate us-east-1 stack. The UAT alarm email in `infrastructure/parameters/uat.json` is empty, so the website stack does not create an alarm topic.
