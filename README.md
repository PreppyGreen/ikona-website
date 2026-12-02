# IKONA website

Draft foundation for the IKONA Hair storefront. Phase 1 is local only. Phase 1B adds the server-side Shopify client and does not call a shop until a development store is configured. It does not deploy AWS, change DNS, or connect the production Shopify shop.

The existing signup site and its DynamoDB newsletter table are outside this repository and must be left as they are.

## Requirements

Node.js 24, matching `.nvmrc`, CircleCI, and AWS Lambda. This project does not support Node.js 26 for acceptance tests even if Nuxt can start on it.

```bash
nvm use
npm ci
test -f .env || cp .env.example .env
npm run certs:local
npm run dev

ngrok http https://localhost:3000 --url=splashing-enforced-jittery.ngrok-free.dev
```

`npm run dev` serves https://localhost:3000 when the mkcert certificate in `.certs/` is present. It trusts that local certificate authority through `NODE_EXTRA_CA_CERTS` and leaves public certificate checks unchanged. ngrok publishes that server at `https://splashing-enforced-jittery.ngrok-free.dev`, which is `NUXT_PUBLIC_SITE_URL`. Shopify Customer Account API uses that public origin: callback `https://splashing-enforced-jittery.ngrok-free.dev/account/callback`, JavaScript origin `https://splashing-enforced-jittery.ngrok-free.dev`, and logout `https://splashing-enforced-jittery.ngrok-free.dev/`. The hostname changes when the free tunnel restarts. Create `.env` from `.env.example` only when `.env` is absent. Never replace an existing `.env`. `.env.example` is the committed name list and contains no credentials.

`npm run certs:local` installs the mkcert local certificate authority and writes `.certs/localhost.pem` and `.certs/localhost-key.pem`. macOS asks for your password so the authority can be trusted. Do not turn off TLS verification. The certificate files and private keys are gitignored. Automated browser tests stay on `http://127.0.0.1:3001` and do not use this certificate.

The session key is a local secret of at least 32 characters. Generate it with `openssl rand -base64 32` and put the single line in `NUXT_SHOPIFY_SESSION_KEY`. It is not a Shopify credential.

The homepage is a draft and is marked `noindex`.

## Checks

```bash
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run build
npm run invoke:lambda
npm run validate:infra
npm run validate:shopify
```

`validate:infra` lints the CloudFormation templates. It does not deploy them. Live and UAT deploys in CircleCI stay off unless a pipeline parameter and a manual approval are both present.

`validate:shopify` loads `.env` when those names are not already in the environment, then exits 2 until the IKONA development store passes every commerce check. The setup and variable names are in `docs/SHOPIFY-INTEGRATION.md`. Do not put tokens in git.

## Documents

Architecture, security, infrastructure, deployment, and the phase plan are in `docs/`. Permanent agent instructions are in `AGENTS.md`.
