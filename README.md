# IKONA website

Draft foundation for the IKONA Hair storefront. Phase 1 is local only. It does not deploy AWS, change DNS, or connect to Shopify.

The existing signup site and its DynamoDB newsletter table are outside this repository and must be left as they are.

## Requirements

Node.js 24, matching `.nvmrc`, CircleCI, and AWS Lambda. This project does not support Node.js 26 for acceptance tests even if Nuxt can start on it.

```bash
nvm use
npm ci
npm run dev
```

The dev server is http://127.0.0.1:3000. The homepage is a draft and is marked `noindex`.

## Checks

```bash
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run build
npm run invoke:lambda
npm run validate:infra
```

`validate:infra` lints the CloudFormation templates. It does not deploy them. Live and UAT deploys in CircleCI stay off unless a pipeline parameter and a manual approval are both present.

## Documents

Architecture, security, infrastructure, deployment, and the phase plan are in `docs/`. Permanent agent instructions are in `AGENTS.md`.
