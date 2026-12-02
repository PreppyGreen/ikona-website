# Deployment and rollback

Phase 1 does not deploy. UAT deployment waits until Phase 5 is accepted. CircleCI runs verification on every pipeline. The UAT and live workflows are off unless the pipeline parameters `deploy_uat` or `deploy_live` are set, and each of those workflows stops for a manual approval. Production approval is that hold, not an automatic promotion.

A future apply, after a separate approval, is:

1. Inventory the current `ikonahair.com` DNS and the signup site. Do not change records in this step.
2. Deploy `certificate.yaml` in us-east-1. Add the DNS validation CNAMEs only when that DNS change is approved. The template does not write them.
3. Build on Node 24 with `npm run build`. Deploy `website.yaml` in eu-west-2 as `uat-ikona-website` first, with a generated origin secret supplied outside git and basic auth enabled for UAT.
4. Deploy `cloudfront-alarms.yaml` in us-east-1 with the distribution ID. The template rejects any other region. The alarm dimensions are `DistributionId` and `Region=Global`.
5. Smoke-test `/api/health` through CloudFront. Confirm a direct API Gateway call without the origin header is rejected.
6. Repeat for live only after UAT is accepted. Do not point the apex at the new distribution until the signup cutover is approved.

Rollback of an application release is `sam deploy` of the previously built artefact to the same stack. CloudFront and Lambda return to that artefact. Hashed assets in the retained S3 bucket can stay. Rollback of a DNS cutover is restoring the previous apex record so the signup site is served again. Do not delete the signup stack as part of a website rollback.

Secrets rotate by setting the previous value, deploying the new value to Lambda and the CloudFront origin header together, confirming traffic, then clearing the previous value. Both values are accepted while the change propagates.

`infrastructure/parameters/live.json` names `ikonahair.com` so the future stack is explicit. Applying it is not part of Phase 1 and would still not change Route 53, because this template creates no DNS records. Creating a CloudFront alias for the apex still requires the certificate and is a production change.
