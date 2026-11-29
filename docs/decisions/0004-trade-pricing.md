# ADR 0004: Trade pricing

## Status

Accepted as the approach to validate. The Phase 1B client refuses a professional price that Shopify did not return for an approved company location. No development-store or Grow checkout has been observed, so the approach is not yet proven.

## Context

Verified salons need a 10% price that a shopper cannot grant to themselves in the browser.

## Options

- One B2B market catalogue with a 10% adjustment, assigned to approved companies.
- An automatic discount for a customer-tag segment.
- A shared discount code.

## Choice

Use the B2B catalogue when Phase 1B shows that Shopify Grow enforces it at checkout for a company contact and does not give it to a retail customer. Staff can create companies in Shopify admin if the Admin API cannot. A discount code is not the control. The segment discount is the fallback and applies at cart and checkout rather than as the product price.

## Consequences

Public pages render the retail price and stay cacheable only when their CSP has no nonce. Trade prices are uncached. Development-store success is not treated as production proof.

## Dependencies

ADR 0002. A Shopify store on the proposed Grow plan.
