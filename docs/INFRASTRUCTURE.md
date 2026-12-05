# Infrastructure

Phase 1 commits templates and does not deploy them.

| Stack | Region | Template |
| --- | --- | --- |
| Certificate | us-east-1 | `infrastructure/templates/certificate.yaml` |
| Website | eu-west-2 | `infrastructure/templates/website.yaml` |
| CloudFront alarms | us-east-1 | `infrastructure/templates/cloudfront-alarms.yaml` |

Stack names for a future apply are `uat-ikona-website` and `live-ikona-website`. The alarm stack needs its own name, for example `uat-ikona-cloudfront-alarms`, because it lives in another region.

The website path is Route 53, unchanged here, then CloudFront, then private S3 for fingerprinted files and API Gateway HTTP API payload 2.0 to Lambda. Lambda timeout is 20 seconds, under the HTTP API limit of 30 seconds. Responses are buffered. The payload limit is 10 MB.

Private CloudFront behaviours, each with caching disabled, include the exact path and the wildcard: `/api` and `/api/*`, `/account` and `/account/*`, `/basket` and `/basket/*`, `/search` and `/search/*`, `/preview` and `/preview/*`. `/account/callback` is more specific and forwards `code`, `state`, `error`, and `iss`. `analytics_trace_id` is not forwarded because the application ignores it. Public HTML forwards no cookies. `/api` allows DELETE, GET, HEAD, OPTIONS, PATCH, POST, and PUT. The callback allows GET and HEAD. Public HTML, including `/catalogue/*`, allows GET, HEAD, and OPTIONS. Adding a product posts to `/api/catalogue/products/{handle}` so CloudFront accepts the method and forwards the basket cookie. A POST on the public behaviour is rejected before it reaches Lambda.

CloudFront metrics are published in us-east-1. The alarm uses dimensions `DistributionId` and `Region=Global`. A rule on that template rejects any other region. Lambda and API Gateway alarms stay in eu-west-2, next to those resources.

Every taggable resource carries `Project=ikona-website`, `Environment`, `Application=ikona-website`, and `CostCentre=ikona-hair`.

Lambda and API Gateway log groups use `LogRetentionDays`, default 30, limited to the CloudWatch retention values. CloudFront standard logs go to a private S3 bucket with access blocked and `BucketOwnerEnforced`. `delivery.logs.amazonaws.com` may write under `cloudfront/` for this account only. A lifecycle rule expires those objects after the same number of days. CloudWatch retention is not used for those access logs.

The origin header `x-ikona-origin-secret` is set by CloudFront, not by the viewer. Direct calls to API Gateway fail closed when verification is on and the secret is empty. Rotation accepts the previous secret until both CloudFront and Lambda use the new value.

UAT basic authentication is a viewer-request CloudFront function. `infrastructure/parameters/uat.json` sets `EnableBasicAuth` to `true`. The username and password are supplied outside git and are not committed. The function covers customer pages, fingerprinted assets, the favicon, `/images/*`, `/brand/*`, account, basket, and API behaviours. `/robots.txt` stays public. A failed challenge returns 401 with `noindex, nofollow, noarchive`. A successful credential is removed before the origin. A template rule allows the switch only when the environment is `uat` and the domain is `uat.ikonahair.com`. The live parameter file keeps it `false`.

There is no DynamoDB table, NAT gateway, WAF, or provisioned concurrency.
