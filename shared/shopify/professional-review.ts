import { PROFESSIONAL_APPLICATION_STATUSES, type ProfessionalApplicationStatus, type StoredProfessionalApplication } from './professional-application.ts'

/** App-owned review record. It is also the application queue index. */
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
  { key: 'schema_version', name: 'Schema version', type: 'single_line_text_field', required: true, filterable: false },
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
  { key: 'operation_claim', name: 'Operation claim', type: 'json', required: false, filterable: false },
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

const SEARCH_TERM = /[^A-Za-z0-9@.+_ -]/g

/** Builds a bounded metaobject query. It never addresses the customer connection. */
export function reviewQueueQuery(filter: 'all' | typeof REVIEW_STATUSES[number], search: string): string {
  const term = search.replace(SEARCH_TERM, '').trim()
  const clauses: string[] = []
  if (filter !== 'all') {
    clauses.push(`fields.status:${filter}`)
  }
  if (term.length > 0) {
    const token = term.split(' ')[0] ?? term
    const exact = `"${term}"`
    clauses.push(`(fields.applicant_name:${exact} OR fields.business_name:${exact} OR fields.email:${exact} OR fields.applicant_name:${token}* OR fields.business_name:${token}* OR fields.email:${token}*)`)
  }
  return clauses.join(' AND ')
}

/**
 * The customer metafield is authoritative. The index is repaired from it.
 * A missing application does not get an index. Two creates for one customer use the same handle.
 * This does not write either record.
 */
export interface ReviewIndexField {
  key: string
  value: string
}

/**
 * Creates the index once, or aligns only its status.
 * An existing record keeps its submission time, notes, audit history, and operation claim.
 */
export function reviewIndexMutation(input: {
  customerNumber: string
  application: StoredProfessionalApplication
  existingStatus: ProfessionalApplicationStatus | null
}): { action: 'create' | 'align' | 'skip', fields: ReviewIndexField[] } {
  if (input.existingStatus === input.application.status) {
    return { action: 'skip', fields: [] }
  }
  if (input.existingStatus !== null) {
    return { action: 'align', fields: [{ key: 'status', value: input.application.status }] }
  }
  const fields: ReviewIndexField[] = [
    { key: 'schema_version', value: String(input.application.schemaVersion) },
    { key: 'customer_id', value: input.customerNumber },
    { key: 'status', value: input.application.status },
    { key: 'applicant_name', value: `${input.application.firstName} ${input.application.lastName}` },
    { key: 'business_name', value: input.application.businessName },
    { key: 'email', value: input.application.email },
    { key: 'submitted_at', value: input.application.submittedAt },
    { key: 'professional_type', value: input.application.professionalType },
    { key: 'postcode', value: input.application.postcode },
    { key: 'methods', value: JSON.stringify(input.application.methods) },
    { key: 'declaration_accepted_at', value: input.application.declarationAcceptedAt },
    { key: 'operation_claim', value: JSON.stringify({ state: 'idle', action: null, operationId: null }) },
    { key: 'audit', value: JSON.stringify([{ at: input.application.submittedAt, action: 'index-created', status: input.application.status }]) },
  ]
  if (input.application.instagram) {
    fields.push({ key: 'instagram', value: input.application.instagram })
  }
  if (input.application.website) {
    fields.push({ key: 'website', value: input.application.website })
  }
  return { action: 'create', fields }
}

export function reviewIndexRecovery(input: {
  applicationStatus: typeof REVIEW_STATUSES[number] | null
  indexStatus: typeof REVIEW_STATUSES[number] | null
}): 'match' | 'create-index' | 'align-index' | 'leave-absent' | 'orphan-index' {
  if (input.applicationStatus === null && input.indexStatus === null) {
    return 'leave-absent'
  }
  if (input.applicationStatus !== null && input.indexStatus === null) {
    return 'create-index'
  }
  if (input.applicationStatus === null) {
    return 'orphan-index'
  }
  return input.applicationStatus === input.indexStatus ? 'match' : 'align-index'
}

export function companyExternalId(customerNumber: string): string {
  return `ikona-customer-${customerNumber}`
}

export function locationExternalId(customerNumber: string): string {
  return `ikona-customer-${customerNumber}-location`
}
