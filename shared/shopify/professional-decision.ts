import { companyExternalId, locationExternalId, type ReviewAction } from './professional-review.ts'
import {
  parseStoredProfessionalApplication,
  type ProfessionalApplicationStatus,
  type StoredProfessionalApplication,
} from './professional-application.ts'

/** Customers accepted in earlier phases. A decision must not change them. */
export const PROTECTED_PROFESSIONAL_CUSTOMERS = [
  { id: 'gid://shopify/Customer/29602650685770', email: 'hello@ikonahair.com' },
  { id: 'gid://shopify/Customer/29603370631498', email: 'professional@ikonahair.com' },
] as const

export const DECISION_LEASE_MS = 90_000
export const PROFESSIONAL_MARKET_LOCK_KEY = 'professional_market_lock'

export const DECISION_STAGES = ['claimed', 'company', 'location', 'contact', 'role', 'market', 'price', 'recorded'] as const
export type DecisionStage = typeof DECISION_STAGES[number]

export interface VerifiedBusinessAddress {
  address1: string
  city: string
  postcode: string
  countryCode: 'GB'
}

export interface DecisionOperation {
  state: 'active' | 'interrupted'
  operationId: string
  action: ReviewAction
  reviewerId: string
  startedAt: string
  heartbeatAt: string
  stage: DecisionStage
  companyId: string | null
  locationId: string | null
  contactId: string | null
  roleAssignmentId: string | null
}

export interface DecisionProvision {
  companyId: string | null
  locationId: string | null
  contactId: string | null
  roleAssignmentId: string | null
}

export interface DecisionApplication extends StoredProfessionalApplication {
  customerDecisionReason: string | null
  verifiedAddress: VerifiedBusinessAddress | null
  operation: DecisionOperation | null
  provision: DecisionProvision | null
}

export interface MarketLock {
  state: 'idle' | 'held'
  operationId: string | null
  customerNumber: string | null
  heldAt: string | null
}

const GID = /^gid:\/\/shopify\/[A-Za-z]+\/\d+$/
const OPERATION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function customerIsProtected(customer: { id: string, email: string | null }): boolean {
  const email = customer.email?.trim().toLowerCase() ?? ''
  return PROTECTED_PROFESSIONAL_CUSTOMERS.some(item => item.id === customer.id || item.email === email)
}

export function parseDecisionApplication(value: string): DecisionApplication | null {
  const stored = parseStoredProfessionalApplication(value)
  if (!stored) {
    return null
  }
  let parsed: Record<string, unknown>
  try {
    parsed = JSON.parse(value) as Record<string, unknown>
  }
  catch {
    return null
  }
  const reason = optionalText(parsed.customerDecisionReason, 500)
  const address = parseAddress(parsed.verifiedAddress)
  const operation = parseOperation(parsed.operation)
  const provision = parseProvision(parsed.provision)
  if (reason === undefined || address === undefined || operation === undefined || provision === undefined) {
    return null
  }
  return {
    ...stored,
    customerDecisionReason: reason,
    verifiedAddress: address,
    operation,
    provision,
  }
}

export function decisionMetafieldValue(application: DecisionApplication): string {
  return JSON.stringify({
    schemaVersion: application.schemaVersion,
    status: application.status,
    submittedAt: application.submittedAt,
    email: application.email,
    firstName: application.firstName,
    lastName: application.lastName,
    businessName: application.businessName,
    professionalType: application.professionalType,
    postcode: application.postcode,
    methods: application.methods,
    instagram: application.instagram,
    website: application.website,
    declarationAcceptedAt: application.declarationAcceptedAt,
    customerDecisionReason: application.customerDecisionReason,
    verifiedAddress: application.verifiedAddress,
    operation: application.operation,
    provision: application.provision,
  })
}

/** A fresh heartbeat is active. A stale or interrupted claim stays recorded and can be resumed. */
export function operationObservation(operation: DecisionOperation | null, now: number): 'none' | 'active' | 'interrupted' {
  if (!operation) {
    return 'none'
  }
  if (operation.state === 'interrupted') {
    return 'interrupted'
  }
  const heartbeat = Date.parse(operation.heartbeatAt)
  if (Number.isNaN(heartbeat) || now - heartbeat >= DECISION_LEASE_MS) {
    return 'interrupted'
  }
  return 'active'
}

export interface DecisionInput {
  action: ReviewAction
  now: string
  reviewerId: string
  operationId: string
  address: VerifiedBusinessAddress | null
  customerReason: string | null
}

export type PreparedDecision =
  | { kind: 'invalid', message: string }
  | { kind: 'conflict', message: string }
  | { kind: 'refuse', message: string }
  | { kind: 'start' | 'resume', application: DecisionApplication }

export function prepareDecision(application: DecisionApplication, input: DecisionInput): PreparedDecision {
  if (!OPERATION_ID.test(input.operationId) || input.reviewerId.trim().length === 0 || Number.isNaN(Date.parse(input.now))) {
    return { kind: 'invalid', message: 'The decision could not be started.' }
  }
  const observed = operationObservation(application.operation, Date.parse(input.now))
  if (observed === 'active' && application.operation) {
    return { kind: 'conflict', message: 'A decision is already in progress.' }
  }
  if (observed === 'interrupted' && application.operation) {
    if (application.operation.action !== input.action) {
      return { kind: 'refuse', message: 'Resume the interrupted decision before starting a different one.' }
    }
    return {
      kind: 'resume',
      application: {
        ...application,
        operation: {
          ...application.operation,
          state: 'active',
          reviewerId: input.reviewerId,
          heartbeatAt: input.now,
        },
      },
    }
  }
  const allowed = allowedAction(application.status, input.action)
  if (!allowed) {
    return { kind: 'refuse', message: 'That decision is not available for the current application.' }
  }
  if (input.action === 'approve') {
    if (!input.address) {
      return { kind: 'invalid', message: 'Enter the verified business address before approving.' }
    }
  }
  if (input.action === 'decline' && !input.customerReason) {
    return { kind: 'invalid', message: 'Enter the reason the customer should see before declining.' }
  }
  return {
    kind: 'start',
    application: {
      ...application,
      verifiedAddress: input.action === 'approve' ? input.address : application.verifiedAddress,
      operation: {
        state: 'active',
        operationId: input.operationId,
        action: input.action,
        reviewerId: input.reviewerId,
        startedAt: input.now,
        heartbeatAt: input.now,
        stage: 'claimed',
        companyId: application.provision?.companyId ?? null,
        locationId: application.provision?.locationId ?? null,
        contactId: application.provision?.contactId ?? null,
        roleAssignmentId: application.provision?.roleAssignmentId ?? null,
      },
    },
  }
}

export function interruptOperation(application: DecisionApplication, now: string): DecisionApplication | null {
  if (!application.operation || Number.isNaN(Date.parse(now))) {
    return null
  }
  return {
    ...application,
    operation: { ...application.operation, state: 'interrupted', heartbeatAt: now },
  }
}

export function advanceOperation(application: DecisionApplication, now: string, completed: DecisionStage, resources: Partial<DecisionProvision>): DecisionApplication | null {
  if (!application.operation || Number.isNaN(Date.parse(now))) {
    return null
  }
  const operation: DecisionOperation = {
    ...application.operation,
    state: 'active',
    heartbeatAt: now,
    stage: completed,
    companyId: 'companyId' in resources ? resources.companyId ?? null : application.operation.companyId,
    locationId: 'locationId' in resources ? resources.locationId ?? null : application.operation.locationId,
    contactId: 'contactId' in resources ? resources.contactId ?? null : application.operation.contactId,
    roleAssignmentId: 'roleAssignmentId' in resources ? resources.roleAssignmentId ?? null : application.operation.roleAssignmentId,
  }
  return {
    ...application,
    operation,
    provision: {
      companyId: operation.companyId,
      locationId: operation.locationId,
      contactId: operation.contactId,
      roleAssignmentId: operation.roleAssignmentId,
    },
  }
}

export function completeDecision(application: DecisionApplication, now: string, status: ProfessionalApplicationStatus, customerDecisionReason: string | null): DecisionApplication | null {
  if (!application.operation || Number.isNaN(Date.parse(now))) {
    return null
  }
  const provision = application.provision
  return {
    ...application,
    status,
    customerDecisionReason,
    operation: null,
    provision,
  }
}

const NEXT_STAGE: Record<ReviewAction, DecisionStage[]> = {
  approve: ['company', 'location', 'contact', 'role', 'market', 'price', 'recorded'],
  decline: ['recorded'],
  reopen: ['recorded'],
  suspend: ['role', 'market', 'price', 'recorded'],
  reinstate: ['role', 'market', 'price', 'recorded'],
}

export function nextDecisionStage(action: ReviewAction, stage: DecisionStage): DecisionStage | null {
  const sequence = NEXT_STAGE[action]
  const position = stage === 'claimed' ? -1 : sequence.indexOf(stage)
  if (stage !== 'claimed' && position === -1) {
    return null
  }
  return sequence[position + 1] ?? null
}

export function readVerifiedAddress(value: unknown): VerifiedBusinessAddress | null | 'invalid' {
  if (value === undefined || value === null) {
    return null
  }
  const address = parseAddress(value)
  return address === undefined || address === null ? 'invalid' : address
}

export function readCustomerReason(value: unknown): string | null | 'invalid' {
  if (value === undefined || value === null || value === '') {
    return null
  }
  const reason = optionalText(value, 500)
  return reason ?? 'invalid'
}

export function readInternalNotes(value: unknown): string | null {
  if (value === undefined || value === null || value === '') {
    return ''
  }
  const notes = optionalText(value, 2000)
  return notes ?? null
}

export function externalIdSearch(externalId: string): string | null {
  if (!/^[\w-]+$/.test(externalId)) {
    return null
  }
  return `external_id:"${externalId}"`
}

export function companyLookupId(customerNumber: string): string {
  return companyExternalId(customerNumber)
}

export function locationLookupId(customerNumber: string): string {
  return locationExternalId(customerNumber)
}

export function singleExternalMatch<T>(nodes: readonly T[], truncated: boolean): 'missing' | 'one' | 'stop' {
  if (truncated || nodes.length > 1) {
    return 'stop'
  }
  return nodes.length === 1 ? 'one' : 'missing'
}

export interface MarketMembership {
  ids: string[]
  truncated: boolean
}

/** Adding one location must keep every location already read. A truncated page is not a safe set. */
export function marketMembershipPlan(current: MarketMembership, locationId: string): { ok: true, add: boolean, requiredIds: string[] } | { ok: false, reason: 'truncated' | 'invalid' } {
  if (!GID.test(locationId) || current.ids.some(id => !GID.test(id))) {
    return { ok: false, reason: 'invalid' }
  }
  if (current.truncated) {
    return { ok: false, reason: 'truncated' }
  }
  const requiredIds = current.ids.includes(locationId) ? [...current.ids] : [...current.ids, locationId]
  return { ok: true, add: !current.ids.includes(locationId), requiredIds }
}

export function marketStillContains(actual: MarketMembership, requiredIds: readonly string[]): boolean {
  if (actual.truncated) {
    return false
  }
  return requiredIds.every(id => actual.ids.includes(id))
}

/** Removing one location must keep every other location already read. A truncated page is not a safe set. */
export function marketRemovalPlan(current: MarketMembership, locationId: string): { ok: true, remove: boolean, remainingIds: string[] } | { ok: false, reason: 'truncated' | 'invalid' } {
  if (!GID.test(locationId) || current.ids.some(id => !GID.test(id))) {
    return { ok: false, reason: 'invalid' }
  }
  if (current.truncated) {
    return { ok: false, reason: 'truncated' }
  }
  const remainingIds = current.ids.filter(id => id !== locationId)
  return { ok: true, remove: remainingIds.length !== current.ids.length, remainingIds }
}

export type LocationRetention = 'remove' | 'shared' | 'unmanaged' | 'unreadable'

/**
 * Only the location created for this customer can leave the market.
 * Another ordering contact, a different external id, or an incomplete contact read keeps the location in place.
 */
export function locationRetention(input: {
  customerNumber: string
  externalId: string | null
  otherOrderingContacts: number
  contactsReadable: boolean
}): LocationRetention {
  if (!input.contactsReadable || !Number.isInteger(input.otherOrderingContacts) || input.otherOrderingContacts < 0 || !/^\d{1,20}$/.test(input.customerNumber)) {
    return 'unreadable'
  }
  if (input.externalId !== locationExternalId(input.customerNumber)) {
    return 'unmanaged'
  }
  if (input.otherOrderingContacts > 0) {
    return 'shared'
  }
  return 'remove'
}

export function idleMarketLock(): MarketLock {
  return { state: 'idle', operationId: null, customerNumber: null, heldAt: null }
}

export function heldMarketLock(operationId: string, customerNumber: string, heldAt: string): MarketLock {
  return { state: 'held', operationId, customerNumber, heldAt }
}

export type MarketLockMove = 'acquire' | 'proceed' | 'wait' | 'invalid'

/**
 * The lock is a compare-and-set around one market write.
 * A fresh holder makes another operation wait. A stale holder can be replaced without deleting locations.
 */
export function marketLockMove(current: MarketLock, operationId: string, customerNumber: string, now: number): MarketLockMove {
  if (!OPERATION_ID.test(operationId) || !/^\d{1,20}$/.test(customerNumber)) {
    return 'invalid'
  }
  if (current.state === 'idle') {
    return 'acquire'
  }
  if (current.operationId === operationId && current.customerNumber === customerNumber) {
    return 'proceed'
  }
  const heldAt = current.heldAt ? Date.parse(current.heldAt) : Number.NaN
  if (Number.isNaN(heldAt) || now - heldAt >= DECISION_LEASE_MS) {
    return 'acquire'
  }
  return 'wait'
}

export function parseMarketLock(value: string | null): MarketLock | null {
  if (value === null) {
    return idleMarketLock()
  }
  try {
    const parsed = JSON.parse(value) as unknown
    if (!parsed || typeof parsed !== 'object') {
      return null
    }
    const record = parsed as Record<string, unknown>
    if (record.state === 'idle') {
      return idleMarketLock()
    }
    if (
      record.state === 'held'
      && typeof record.operationId === 'string'
      && OPERATION_ID.test(record.operationId)
      && typeof record.customerNumber === 'string'
      && /^\d{1,20}$/.test(record.customerNumber)
      && typeof record.heldAt === 'string'
      && !Number.isNaN(Date.parse(record.heldAt))
    ) {
      return heldMarketLock(record.operationId, record.customerNumber, record.heldAt)
    }
    return null
  }
  catch {
    return null
  }
}

export function marketLockValue(lock: MarketLock): string {
  return JSON.stringify(lock)
}

export interface DecisionAuditEntry {
  at: string
  action: ReviewAction | 'resume' | 'interrupt'
  reviewerId: string
  previousStatus: ProfessionalApplicationStatus
  newStatus: ProfessionalApplicationStatus
  operationId: string
  stage: DecisionStage | 'interrupted'
  outcome: 'started' | 'resumed' | 'interrupted' | 'completed'
  priceAmount: string | null
  priceCurrency: string | null
}

export function decisionAuditEntry(input: DecisionAuditEntry): DecisionAuditEntry {
  return { ...input }
}

export function appendAudit(existing: string | null, entry: DecisionAuditEntry): string {
  const history = parseAudit(existing)
  history.push(entry)
  return JSON.stringify(history.slice(-50))
}

export function parseAudit(value: string | null): DecisionAuditEntry[] {
  if (!value) {
    return []
  }
  try {
    const parsed = JSON.parse(value) as unknown
    if (!Array.isArray(parsed)) {
      return []
    }
    return parsed.filter(isAuditEntry)
  }
  catch {
    return []
  }
}

/** Shopify must return the price. Equality with retail means the professional catalogue was not applied. */
function moneyScale(value: string): string | null {
  const match = /^(\d+)(?:\.(\d{1,4}))?$/.exec(value)
  if (!match) {
    return null
  }
  const fraction = (match[2] ?? '').padEnd(4, '0')
  return `${match[1] ?? '0'}.${fraction}`
}

export const GENIUS_WEFT_PRICE_SKUS = ['IK-GW-20-001', 'IK-GW-22-001', 'IK-GW-24-001'] as const

/** Amounts Shopify has returned for these development-store variants. They are not calculated here. */
export const GENIUS_WEFT_RETAIL_AMOUNTS = {
  'IK-GW-20-001': '375.00',
  'IK-GW-22-001': '425.00',
  'IK-GW-24-001': '475.00',
} as const

export const GENIUS_WEFT_PROFESSIONAL_AMOUNTS = {
  'IK-GW-20-001': '337.50',
  'IK-GW-22-001': '382.50',
  'IK-GW-24-001': '427.50',
} as const

export interface ObservedVariantPrice {
  sku: string
  retailAmount: string
  contextualAmount: string | null
  currencyCode: string | null
}

export function moneyMatches(left: string, right: string): boolean {
  const first = moneyScale(left)
  const second = moneyScale(right)
  return first !== null && first === second
}

export function cataloguePricesConfirmed(variants: readonly ObservedVariantPrice[], expected: Readonly<Record<string, string>>, kind: 'professional' | 'retail'): { ok: true, amount: string, currency: 'GBP' } | { ok: false } {
  for (const sku of GENIUS_WEFT_PRICE_SKUS) {
    const variant = variants.find(item => item.sku === sku)
    const target = expected[sku]
    const retail = GENIUS_WEFT_RETAIL_AMOUNTS[sku]
    if (!variant || !target || variant.currencyCode !== 'GBP' || variant.contextualAmount === null) {
      return { ok: false }
    }
    if (!moneyMatches(variant.retailAmount, retail) || !moneyMatches(variant.contextualAmount, target)) {
      return { ok: false }
    }
    const professional = !moneyMatches(variant.contextualAmount, variant.retailAmount)
    if (kind === 'professional' ? !professional : professional) {
      return { ok: false }
    }
  }
  const twenty = variants.find(item => item.sku === 'IK-GW-20-001')
  return twenty?.contextualAmount ? { ok: true, amount: twenty.contextualAmount, currency: 'GBP' } : { ok: false }
}

export function professionalPriceObserved(retailAmount: string, contextual: { amount: string, currencyCode: string } | null): { ok: true, amount: string, currency: 'GBP' } | { ok: false } {
  if (!contextual || contextual.currencyCode !== 'GBP') {
    return { ok: false }
  }
  const retail = moneyScale(retailAmount)
  const observed = moneyScale(contextual.amount)
  if (retail === null || observed === null || observed === retail) {
    return { ok: false }
  }
  return { ok: true, amount: contextual.amount, currency: 'GBP' }
}

export function claimWasLost(codes: readonly string[]): boolean {
  return codes.some(code => code === 'STALE_OBJECT' || code === 'INVALID_COMPARE_DIGEST')
}

function allowedAction(status: ProfessionalApplicationStatus, action: ReviewAction): boolean {
  if (action === 'approve' || action === 'decline') {
    return status === 'pending'
  }
  if (action === 'reopen') {
    return status === 'declined'
  }
  if (action === 'suspend') {
    return status === 'approved'
  }
  return status === 'suspended'
}

function optionalText(value: unknown, max: number): string | null | undefined {
  if (value === undefined || value === null) {
    return null
  }
  if (typeof value !== 'string') {
    return undefined
  }
  const trimmed = value.trim().replace(/\s+/g, ' ')
  if (trimmed.length === 0 || trimmed.length > max) {
    return undefined
  }
  for (let index = 0; index < trimmed.length; index += 1) {
    const code = trimmed.charCodeAt(index)
    if (code < 32 || code === 127 || trimmed[index] === '<' || trimmed[index] === '>') {
      return undefined
    }
  }
  return trimmed
}

function parseAddress(value: unknown): VerifiedBusinessAddress | null | undefined {
  if (value === undefined || value === null) {
    return null
  }
  if (!value || typeof value !== 'object') {
    return undefined
  }
  const record = value as Record<string, unknown>
  const address1 = optionalText(record.address1, 120)
  const city = optionalText(record.city, 80)
  const postcode = optionalText(record.postcode, 10)
  if (!address1 || !city || !postcode || record.countryCode !== 'GB') {
    return undefined
  }
  const compact = postcode.toUpperCase().replace(/\s+/g, '')
  if (!/^(GIR0AA|[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2})$/.test(compact)) {
    return undefined
  }
  return {
    address1,
    city,
    postcode: `${compact.slice(0, -3)} ${compact.slice(-3)}`,
    countryCode: 'GB',
  }
}

function parseOperation(value: unknown): DecisionOperation | null | undefined {
  if (value === undefined || value === null) {
    return null
  }
  if (!value || typeof value !== 'object') {
    return undefined
  }
  const record = value as Record<string, unknown>
  const action = record.action
  if (
    (record.state !== 'active' && record.state !== 'interrupted')
    || typeof record.operationId !== 'string'
    || !OPERATION_ID.test(record.operationId)
    || (action !== 'approve' && action !== 'decline' && action !== 'suspend' && action !== 'reinstate' && action !== 'reopen')
    || typeof record.reviewerId !== 'string'
    || record.reviewerId.trim().length === 0
    || typeof record.startedAt !== 'string'
    || Number.isNaN(Date.parse(record.startedAt))
    || typeof record.heartbeatAt !== 'string'
    || Number.isNaN(Date.parse(record.heartbeatAt))
    || !DECISION_STAGES.includes(record.stage as DecisionStage)
    || !nullableId(record.companyId)
    || !nullableId(record.locationId)
    || !nullableId(record.contactId)
    || !nullableId(record.roleAssignmentId)
  ) {
    return undefined
  }
  return {
    state: record.state,
    operationId: record.operationId,
    action,
    reviewerId: record.reviewerId,
    startedAt: record.startedAt,
    heartbeatAt: record.heartbeatAt,
    stage: record.stage as DecisionStage,
    companyId: record.companyId as string | null,
    locationId: record.locationId as string | null,
    contactId: record.contactId as string | null,
    roleAssignmentId: record.roleAssignmentId as string | null,
  }
}

function parseProvision(value: unknown): DecisionProvision | null | undefined {
  if (value === undefined || value === null) {
    return null
  }
  if (!value || typeof value !== 'object') {
    return undefined
  }
  const record = value as Record<string, unknown>
  if (!nullableId(record.companyId) || !nullableId(record.locationId) || !nullableId(record.contactId) || !nullableId(record.roleAssignmentId)) {
    return undefined
  }
  return {
    companyId: record.companyId as string | null,
    locationId: record.locationId as string | null,
    contactId: record.contactId as string | null,
    roleAssignmentId: record.roleAssignmentId as string | null,
  }
}

function nullableId(value: unknown): boolean {
  return value === null || (typeof value === 'string' && GID.test(value))
}

function isAuditEntry(value: unknown): value is DecisionAuditEntry {
  if (!value || typeof value !== 'object') {
    return false
  }
  const record = value as Record<string, unknown>
  return typeof record.at === 'string'
    && typeof record.action === 'string'
    && typeof record.reviewerId === 'string'
    && typeof record.operationId === 'string'
    && typeof record.outcome === 'string'
}
