# Testing

Use Node.js 24, matching `.nvmrc`, CircleCI, and Lambda.

```bash
nvm use
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run build
npm run invoke:lambda
npm run validate:infra
```

The approved homepage screenshots in `docs/design/review/phase-2c/` are visual regression references. The approved shop and collection screenshots in `docs/design/review/phase-3a-final/` are the catalogue visual baseline. Neither set is compared automatically. `npm run test:e2e` checks the homepage behaviour those frames rely on: no horizontal overflow, the skip link and keyboard focus, the mobile menu, shade-name size, the professional introduction, and the absence of unpublished account and basket links. It also checks the published shop and collection routes.

`npm run test` covers cache isolation, nonce handling, origin-secret rotation, the UAT basic-authentication function, deploy overrides, the release check, log redaction, the provisional palette, the CloudFront template paths, and the Phase 1B Shopify client. Those Shopify tests use fixtures and an injected HTTP client. They are not live development-store results. `npm run test:e2e` opens the homepage on `http://127.0.0.1:3001`. In CircleCI the development server has no Shopify credentials, so the catalogue, basket, checkout, and product journeys are skipped, and a guest account call is expected to fail closed with 503. Locally, `.env` supplies the development store and those journeys run. CircleCI uses one Playwright worker. Do not attach the `ikona-uat` context to the test job. `npm run validate:shopify` loads `.env` with Node's `--env-file-if-exists` and does not replace variables already present in the process. It is the live development-store check and exits 2 when credentials are absent or a check has not passed. `npm run test:e2e` opens the homepage on `http://127.0.0.1:3001`, uses the skip link, opens the mobile menu, and checks that the newsletter form does not claim to send an address. It also opens `/dev/design-system` on that development server, checks a shade, the quantity control, and a dialog. The showcase route returns 404 from a production build. That server has HTTPS turned off so the test does not depend on the local mkcert certificate. Shopify login uses `https://splashing-enforced-jittery.ngrok-free.dev`, the ngrok tunnel in front of the local HTTPS server. The 29 November 2026 browser authentication results are recorded in `docs/SHOPIFY-INTEGRATION.md`. That session does not change the `customer-login` result from `npm run validate:shopify`, which remains not run. `npm run invoke:lambda` calls the built handler with an API Gateway payload 2.0 event. On 4 December 2026 a UAT production build served the accepted customer pages. `sam` was not installed, so the template lint was not run.

The infrastructure command lints all three templates. It does not deploy them.

Later phases repeat the cache tests against real Shopify responses, including an approved trade customer and a retail customer. Tests use synthetic data and a development store. They do not call the production shop or the signup DynamoDB table.
