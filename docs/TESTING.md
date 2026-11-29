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

`npm run test` covers cache isolation, nonce handling, origin-secret rotation, log redaction, the provisional palette, the CloudFront template paths, and the Phase 1B Shopify client. Those Shopify tests use fixtures and an injected HTTP client. They are not live development-store results. `npm run validate:shopify` loads `.env` with Node's `--env-file-if-exists` and does not replace variables already present in the process. It is the live development-store check and exits 2 when credentials are absent or a check has not passed. `npm run test:e2e` opens the draft homepage on `http://127.0.0.1:3001`, uses the skip link, and opens the mobile menu. It also opens `/dev/design-system` on that development server, checks a shade, the quantity control, and a dialog. The showcase route returns 404 from a production build. That server has HTTPS turned off so the test does not depend on the local mkcert certificate. Shopify login uses `https://splashing-enforced-jittery.ngrok-free.dev`, the ngrok tunnel in front of the local HTTPS server. The 29 November 2026 browser authentication results are recorded in `docs/SHOPIFY-INTEGRATION.md`. That session does not change the `customer-login` result from `npm run validate:shopify`, which remains not run. `npm run invoke:lambda` calls the built handler with an API Gateway payload 2.0 event.

The infrastructure command lints all three templates. It does not deploy them.

Later phases repeat the cache tests against real Shopify responses, including an approved trade customer and a retail customer. Tests use synthetic data and a development store. They do not call the production shop or the signup DynamoDB table.
