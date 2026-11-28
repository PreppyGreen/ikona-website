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

`npm run test` covers cache isolation, nonce handling, origin-secret rotation, log redaction, the provisional palette, and the CloudFront template paths. `npm run test:e2e` opens the draft homepage, uses the skip link, and opens the mobile menu. `npm run invoke:lambda` calls the built handler with an API Gateway payload 2.0 event.

The infrastructure command lints all three templates. It does not deploy them.

Later phases repeat the cache tests against real Shopify responses, including an approved trade customer and a retail customer. Tests use synthetic data and a development store. They do not call the production shop or the signup DynamoDB table.
