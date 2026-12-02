import { PROFESSIONAL_APPLICATION_STATUSES } from './professional-application.ts'

/** App-owned review record. It is also the proposed application index. It has not been created. */
export const PROFESSIONAL_REVIEW_TYPE = '$app:professional_review'
export const PROFESSIONAL_REVIEW_HANDLE_PREFIX = 'professional-review-'

export const PROFESSIONAL_REVIEW_ACCESS = {
  admin: 'MERCHANT_READ',
  storefront: 'NONE',
  customerAccount: 'NONE',
} as const

/**
 * Filterable fields are single-line or date-time values. JSON and notes are not the queue index.
 * `customer_decision_reason` is the only text that a later milestone may copy to the customer.
 * Internal notes, the audit history, and the operation claim stay on this private record.
 */
export const PROFESSIONAL_REVIEW_FIELDS = [
  { key: 'customer_id', name: 'Customer', type: 'single_line_text_field', required: true, filterable: true },
  { key: 'status', name: 'Status', type: 'single_line_text_field', required: true, filterable: true },
  { key: 'applicant_name', name: 'Applicant name', type: 'single_line_text_field', required: true, filterable: true },
  { key: 'business_name', name: 'Business name', type: 'single_line_text_field', required: true, filterable: true },
  { key: 'email', name: 'Email', type: 'single_line_text_field', required: true, filterable: true },
  { key: 'submitted_at', name: 'Submitted', type: 'date_time', required: true, filterable: true },
  { key: 'professional_type', name: 'Professional type', type: 'single_line_text_field', required: true, filterable: false },
  { key: 'postcode', name: 'Business postcode', type: 'single_line_text_field', required: true, filterable: false },
  { key: 'methods', name: 'Extension methods', type: 'list.single_line_text_field', required: true, filterable: false },
  { key: 'instagram', name: 'Instagram', type: 'single_line_text_field', required: false, filterable: false },
  { key: 'website', name: 'Website', type: 'url', required: false, filterable: false },
  { key: 'declaration_accepted_at', name: 'Declaration accepted', type: 'date_time', required: true, filterable: false },
  { key: 'customer_decision_reason', name: 'Customer decision reason', type: 'multi_line_text_field', required: false, filterable: false },
  { key: 'internal_notes', name: 'Internal notes', type: 'multi_line_text_field', required: false, filterable: false },
  { key: 'verified_address1', name: 'Verified street', type: 'single_line_text_field', required: false, filterable: false },
  { key: 'verified_city', name: 'Verified city', type: 'single_line_text_field', required: false, filterable: false },
  { key: 'verified_postcode', name: 'Verified postcode', type: 'single_line_text_field', required: false, filterable: false },
  { key: 'verified_country', name: 'Verified country', type: 'single_line_text_field', required: false, filterable: false },
  { key: 'company_id', name: 'Company', type: 'single_line_text_field', required: false, filterable: false },
  { key: 'location_id', name: 'Location', type: 'single_line_text_field', required: false, filterable: false },
  { key: 'contact_id', name: 'Contact', type: 'single_line_text_field', required: false, filterable: false },
  { key: 'role_assignment_id', name: 'Role assignment', type: 'single_line_text_field', required: false, filterable: false },
  { key: 'provisioning_step', name: 'Provisioning step', type: 'single_line_text_field', required: false, filterable: false },
  { key: 'audit', name: 'Audit history', type: 'json', required: false, filterable: false },
] as const

export const REVIEW_STATUSES = PROFESSIONAL_APPLICATION_STATUSES

export type ReviewAction = 'approve' | 'decline' | 'suspend' | 'reinstate' | 'reopen'

export interface OperationClaim {
  state: 'idle' | 'open'
  action: ReviewAction | null
  operationId: string | null
}

export function reviewHandle(customerNumber: string): string {
  return `${PROFESSIONAL_REVIEW_HANDLE_PREFIX}${customerNumber}`
}

/**
 * A compare-and-set claim is taken before any Shopify company, location, market, or role mutation.
 * Shopify stores the claim, so it holds across Lambda instances. An in-memory lock is not used.
 * The losing request stops and reads the stored claim instead of creating another resource.
 */
export function claimOperation(current: OperationClaim, action: ReviewAction, operationId: string): { ok: true, claim: OperationClaim } | { ok: false, reason: 'busy' | 'invalid' } {
  if (current.state !== 'idle' || operationId.length === 0) {
    return { ok: false, reason: current.state === 'idle' ? 'invalid' : 'busy' }
  }
  return { ok: true, claim: { state: 'open', action, operationId } }
}

/**
 * Shopify documents external IDs as unique. Recovery does not assume that.
 * A missing ID means the mutation was not found. One match can be saved and resumed.
 * Two matches, or a further page, stop provisioning.
 */
export function externalIdRecovery(count: number, hasNextPage: boolean): 'missing' | 'resume' | 'stop' {
  if (hasNextPage || count > 1 || count < 0) {
    return 'stop'
  }
  return count === 1 ? 'resume' : 'missing'
}

export function companyExternalId(customerNumber: string): string {
  return `ikona-customer-${customerNumber}`
}

export function locationExternalId(customerNumber: string): string {
  return `ikona-customer-${customerNumber}-location`
}
