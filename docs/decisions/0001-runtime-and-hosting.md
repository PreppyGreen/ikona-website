# ADR 0001: Runtime and hosting

## Status

Accepted.

## Context

The storefront needs server rendering, a low fixed cost, and a path that does not disturb the existing signup site.

## Options

- Nitro on Lambda behind an HTTP API, with CloudFront and private S3.
- Lambda Function URL with origin access control.
- API Gateway REST API with response streaming.
- Nitro 3, which Nuxt 4.7 can opt into and marks as experimental.

## Choice

Nuxt 4.7 with bundled Nitro 2, preset `aws-lambda`, streaming off, Node.js 24, HTTP API payload 2.0, CloudFront, and private S3. The certificate and CloudFront alarms are in us-east-1. The application is in eu-west-2.

## Consequences

Responses are buffered and limited to 30 seconds and 10 MB. HTTP APIs have no resource policy, so CloudFront injects an origin secret. A nonce in the CSP cannot be placed in the public cache.

## Dependencies

None. Shopify and the CMS are separate decisions.
