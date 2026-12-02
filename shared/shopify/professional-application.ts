/** Customer-owned application. Absent means the customer has not applied. */
/** App-owned namespace. Merchant-read access is rejected on an ordinary namespace. */
export const PROFESSIONAL_APPLICATION_NAMESPACE = '$app:ikona'
export const PROFESSIONAL_APPLICATION_KEY = 'professional_application'
export const PROFESSIONAL_APPLICATION_TYPE = 'json'
export const PROFESSIONAL_APPLICATION_SCHEMA_VERSION = 1

/**
 * Admin staff can read the value. The Storefront API cannot.
 * The customer account can read it and cannot write it, so a shopper cannot set a status.
 * Creating and writing the value needs the Admin `write_customers` scope.
 */
export const PROFESSIONAL_APPLICATION_ACCESS = {
  admin: 'MERCHANT_READ',
  storefront: 'NONE',
  customerAccount: 'READ',
} as const

export const PROFESSIONAL_APPLICATION_STATUSES = ['pending', 'approved', 'declined', 'suspended'] as const
export type ProfessionalApplicationStatus = typeof PROFESSIONAL_APPLICATION_STATUSES[number]
export type ProfessionalApplicationView = ProfessionalApplicationStatus | 'not-applied' | 'unavailable'

export const PROFESSIONAL_TYPES = [
  { value: 'salon-owner', label: 'Salon owner' },
  { value: 'salon-stylist', label: 'Salon-based stylist' },
  { value: 'independent-stylist', label: 'Independent stylist' },
  { value: 'mobile-stylist', label: 'Mobile stylist' },
  { value: 'other', label: 'Other' },
] as const

export const EXTENSION_METHODS = [
  { value: 'genius-wefts', label: 'Wefts' },
  { value: 'nano-extensions', label: 'Nano rings' },
  { value: 'invisi-tapes', label: 'Tape-ins' },
] as const

export type ProfessionalType = typeof PROFESSIONAL_TYPES[number]['value']
export type ExtensionMethod = typeof EXTENSION_METHODS[number]['value']

export interface ProfessionalApplicant {
  id: string
  email: string
  firstName: string
  lastName: string
}

export interface ProfessionalApplicationInput {
  firstName: string
  lastName: string
  businessName: string
  professionalType: ProfessionalType
  postcode: string
  methods: ExtensionMethod[]
  instagram: string | null
  website: string | null
}

export interface StoredProfessionalApplication extends ProfessionalApplicationInput {
  schemaVersion: typeof PROFESSIONAL_APPLICATION_SCHEMA_VERSION
  status: ProfessionalApplicationStatus
  submittedAt: string
  email: string
  declarationAcceptedAt: string
}

export const CUSTOMER_PROFESSIONAL_APPLICATION = `
  query CustomerProfessionalApplication($id: ID!) {
    customer(id: $id) {
      id
      metafield(namespace: "${PROFESSIONAL_APPLICATION_NAMESPACE}", key: "${PROFESSIONAL_APPLICATION_KEY}") {
        type
        value
      }
    }
  }
`

export const SET_PROFESSIONAL_APPLICATION = `
  mutation SetProfessionalApplication($metafields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $metafields) {
      metafields { id }
      userErrors { field message }
    }
  }
`

const CUSTOMER_GID = /^gid:\/\/shopify\/Customer\/\d+$/
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const UK_POSTCODE = /^(GIR\s*0AA|[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2})$/i
const INSTAGRAM_HANDLE = /^@?[A-Za-z0-9._]{1,30}$/
const APPLICATION_LIMIT = 5
const APPLICATION_WINDOW_MS = 10 * 60 * 1000

export function professionalAccessMessage(status: ProfessionalApplicationView): { body: string, href: string, label: string } {
  if (status === 'not-applied') {
    return {
      body: 'Apply with your customer account.',
      href: '/professionals/apply',
      label: 'Apply for professional access',
    }
  }
  if (status === 'pending') {
    return {
      body: 'Your application is being reviewed.',
      href: '/professionals/apply',
      label: 'View your application',
    }
  }
  if (status === 'approved') {
    return {
      body: 'Your application has been approved.',
      href: '/professionals',
      label: 'Professional access',
    }
  }
  if (status === 'declined') {
    return {
      body: 'Your application was not approved.',
      href: '/professionals',
      label: 'Professional access',
    }
  }
  if (status === 'suspended') {
    return {
      body: 'Professional access is not available on this account.',
      href: '/professionals',
      label: 'Professional access',
    }
  }
  return {
    body: 'Professional access could not be confirmed.',
    href: '/professionals',
    label: 'Professional access',
  }
}

export interface ProfessionalAccountLine {
  label: string
  value: string
}

export type ProfessionalAccountMode = 'apply' | 'active' | 'submitted' | 'unavailable'

export interface ProfessionalAccountPanel {
  mode: ProfessionalAccountMode
  body: string
  href: string
  label: string
  support: boolean
  details: ProfessionalAccountLine[]
}

const PROFESSIONAL_COLLECTION = '/collections/hair-extensions'

export function professionalDecisionReason(value: unknown): string | null {
  return text(value, 500)
}

function choiceLabel(value: string, choices: readonly { value: string, label: string }[]): string {
  return choices.find(choice => choice.value === value)?.label ?? value
}

const APPLICATION_STATUS_LABELS: Record<ProfessionalApplicationStatus, string> = {
  pending: 'Pending review',
  approved: 'Approved',
  declined: 'Declined',
  suspended: 'Suspended',
}

function submittedLines(application: StoredProfessionalApplication, reason: string | null, pricing: string): ProfessionalAccountLine[] {
  const lines: ProfessionalAccountLine[] = [
    { label: 'Application status', value: APPLICATION_STATUS_LABELS[application.status] },
    { label: 'Professional pricing', value: pricing },
    { label: 'Business name', value: application.businessName },
    { label: 'Professional type', value: choiceLabel(application.professionalType, PROFESSIONAL_TYPES) },
    { label: 'Business postcode', value: application.postcode },
    { label: 'Extension methods', value: application.methods.map(method => choiceLabel(method, EXTENSION_METHODS)).join(', ') },
  ]
  if (application.instagram) {
    lines.push({ label: 'Instagram', value: application.instagram })
  }
  if (application.website) {
    lines.push({ label: 'Website', value: application.website })
  }
  const submitted = new Date(application.submittedAt)
  lines.push({
    label: 'Submitted',
    value: new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'Europe/London' }).format(submitted),
  })
  if (reason) {
    lines.push({ label: 'Decision', value: reason })
  }
  return lines
}

/**
 * Customer account copy. Pricing follows the server eligibility result.
 * An approved application does not, by itself, make professional pricing active.
 * The panel omits internal notes, the verified address, operation state, and every price.
 * The submitted date is the calendar day in London. The stored timestamp is unchanged.
 */
export function professionalAccountPanel(input: {
  application: StoredProfessionalApplication | null
  eligible: boolean
  eligibilityKnown: boolean
  companyName: string | null
  locationName: string | null
  customerDecisionReason: string | null
}): ProfessionalAccountPanel {
  const application = input.application
  const collection = {
    href: PROFESSIONAL_COLLECTION,
    label: 'Explore the professional collection',
    support: false,
  }
  if (!application && input.eligible && input.locationName) {
    return {
      mode: 'active',
      body: 'Your professional access is active. You do not need to submit an application.',
      ...collection,
      details: [
        { label: 'Professional pricing', value: 'Active' },
        { label: 'Application', value: 'Not required' },
        { label: 'Business', value: input.companyName || 'Not recorded' },
        { label: 'Company location', value: input.locationName },
      ],
    }
  }
  if (!application && !input.eligibilityKnown) {
    return {
      mode: 'unavailable',
      body: 'Professional access could not be confirmed.',
      href: '/professionals',
      label: 'Professional access',
      support: false,
      details: [],
    }
  }
  if (!application) {
    const message = professionalAccessMessage('not-applied')
    return { mode: 'apply', ...message, support: false, details: [] }
  }
  const pricing = input.eligible ? 'Active' : 'Not active'
  const details = submittedLines(application, input.customerDecisionReason, pricing)
  if (input.eligible && input.locationName) {
    details.splice(2, 0, { label: 'Company location', value: input.locationName })
  }
  if (application.status === 'approved' && input.eligible) {
    return {
      mode: 'submitted',
      body: 'Your application has been approved and your professional pricing is now active.',
      ...collection,
      details,
    }
  }
  if (application.status === 'approved' && input.eligibilityKnown) {
    return {
      mode: 'submitted',
      body: 'Your application has been approved, but your professional pricing is not currently active. Please contact us for assistance.',
      href: '',
      label: '',
      support: true,
      details,
    }
  }
  if (!input.eligibilityKnown) {
    return {
      mode: 'submitted',
      body: 'Professional access could not be confirmed.',
      href: '/professionals',
      label: 'Professional access',
      support: false,
      details,
    }
  }
  if (application.status === 'pending') {
    return {
      mode: 'submitted',
      body: 'Your application is currently under review.',
      href: '/professionals/apply',
      label: 'View your application',
      support: false,
      details,
    }
  }
  if (application.status === 'declined') {
    return {
      mode: 'submitted',
      body: 'Unfortunately, we were unable to approve your application.',
      href: '',
      label: '',
      support: true,
      details,
    }
  }
  return {
    mode: 'submitted',
    body: 'Your professional access is currently unavailable. Please contact us for assistance.',
    href: '',
    label: '',
    support: true,
    details,
  }
}

function originOf(value: string | null | undefined): string | null {
  if (!value) {
    return null
  }
  try {
    return new URL(value).origin
  }
  catch {
    return null
  }
}

export function applicationRequestIsSameOrigin(siteUrl: string, requestOrigin: string | null | undefined, origin: string | null | undefined, referer: string | null | undefined): boolean {
  const allowed = new Set([originOf(siteUrl), originOf(requestOrigin)].filter((value): value is string => value !== null))
  const presented = originOf(origin) ?? originOf(referer)
  return presented !== null && allowed.has(presented)
}

export function allowApplicationAttempt(store: Map<string, number[]>, customerId: string, now: number): boolean {
  const recent = (store.get(customerId) ?? []).filter(time => now - time < APPLICATION_WINDOW_MS)
  if (recent.length >= APPLICATION_LIMIT) {
    store.set(customerId, recent)
    return false
  }
  recent.push(now)
  store.set(customerId, recent)
  return true
}

function text(value: unknown, max: number): string | null {
  if (typeof value !== 'string') {
    return null
  }
  const trimmed = value.trim().replace(/\s+/g, ' ')
  if (trimmed.length === 0 || trimmed.length > max) {
    return null
  }
  for (let index = 0; index < trimmed.length; index += 1) {
    const code = trimmed.charCodeAt(index)
    if (code < 32 || code === 127 || trimmed[index] === '<' || trimmed[index] === '>') {
      return null
    }
  }
  return trimmed
}

function normalisePostcode(value: unknown): string | null {
  const trimmed = text(value, 10)
  if (!trimmed || !UK_POSTCODE.test(trimmed)) {
    return null
  }
  const compact = trimmed.toUpperCase().replace(/\s+/g, '')
  return `${compact.slice(0, -3)} ${compact.slice(-3)}`
}

function normaliseInstagram(value: unknown): string | null | undefined {
  if (value === undefined || value === null || value === '') {
    return null
  }
  const trimmed = text(value, 80)
  if (!trimmed) {
    return undefined
  }
  if (INSTAGRAM_HANDLE.test(trimmed)) {
    return trimmed.startsWith('@') ? trimmed : `@${trimmed}`
  }
  try {
    const url = new URL(trimmed)
    const host = url.hostname.toLowerCase()
    if (url.protocol !== 'https:' || (host !== 'instagram.com' && host !== 'www.instagram.com')) {
      return undefined
    }
    const handle = url.pathname.split('/').filter(Boolean)[0] ?? ''
    if (!INSTAGRAM_HANDLE.test(handle)) {
      return undefined
    }
    return `@${handle.replace(/^@/, '')}`
  }
  catch {
    return undefined
  }
}

function normaliseWebsite(value: unknown): string | null | undefined {
  if (value === undefined || value === null || value === '') {
    return null
  }
  const trimmed = text(value, 200)
  if (!trimmed) {
    return undefined
  }
  try {
    const url = new URL(trimmed)
    if (url.protocol !== 'https:' || url.username || url.password || !url.hostname.includes('.')) {
      return undefined
    }
    return url.toString()
  }
  catch {
    return undefined
  }
}

export function readProfessionalApplicationInput(body: unknown): { ok: true, value: ProfessionalApplicationInput } | { ok: false, fields: Record<string, string> } {
  const source = body && typeof body === 'object' ? body as Record<string, unknown> : {}
  const fields: Record<string, string> = {}
  const firstName = text(source.firstName, 40)
  const lastName = text(source.lastName, 40)
  const businessName = text(source.businessName, 80)
  const professionalType = PROFESSIONAL_TYPES.find(type => type.value === source.professionalType)?.value
  const postcode = normalisePostcode(source.postcode)
  const submittedMethods = Array.isArray(source.methods) ? source.methods : []
  const methods = EXTENSION_METHODS.map(method => method.value).filter(method => submittedMethods.includes(method))
  const instagram = normaliseInstagram(source.instagram)
  const website = normaliseWebsite(source.website)
  if (!firstName) {
    fields.firstName = 'Enter your first name.'
  }
  if (!lastName) {
    fields.lastName = 'Enter your last name.'
  }
  if (!businessName) {
    fields.businessName = 'Enter the business or salon name.'
  }
  if (!professionalType) {
    fields.professionalType = 'Select a professional type.'
  }
  if (!postcode) {
    fields.postcode = 'Enter a business postcode.'
  }
  if (!Array.isArray(source.methods) || methods.length === 0 || source.methods.some(method => typeof method !== 'string' || !EXTENSION_METHODS.some(item => item.value === method))) {
    fields.methods = 'Select at least one extension method.'
  }
  if (instagram === undefined) {
    fields.instagram = 'Enter an Instagram profile as a name or a link.'
  }
  if (website === undefined) {
    fields.website = 'Enter a website beginning with https://.'
  }
  if (source.declaration !== true) {
    fields.declaration = 'Confirm that you are a hair extension professional and that these details are accurate.'
  }
  if (Object.keys(fields).length > 0 || !firstName || !lastName || !businessName || !professionalType || !postcode || instagram === undefined || website === undefined) {
    return { ok: false, fields }
  }
  return {
    ok: true,
    value: { firstName, lastName, businessName, professionalType, postcode, methods, instagram, website },
  }
}

export function parseStoredProfessionalApplication(value: string): StoredProfessionalApplication | null {
  try {
    const parsed = JSON.parse(value) as unknown
    if (!parsed || typeof parsed !== 'object') {
      return null
    }
    const record = parsed as Record<string, unknown>
    const status = PROFESSIONAL_APPLICATION_STATUSES.find(item => item === record.status)
    const methodsAreKnown = Array.isArray(record.methods)
      && record.methods.length > 0
      && record.methods.every(method => EXTENSION_METHODS.some(item => item.value === method))
    if (
      record.schemaVersion !== PROFESSIONAL_APPLICATION_SCHEMA_VERSION
      || !status
      || typeof record.submittedAt !== 'string'
      || Number.isNaN(Date.parse(record.submittedAt))
      || typeof record.email !== 'string'
      || !EMAIL.test(record.email)
      || !text(record.firstName, 40)
      || !text(record.lastName, 40)
      || !text(record.businessName, 80)
      || !PROFESSIONAL_TYPES.some(type => type.value === record.professionalType)
      || !normalisePostcode(record.postcode)
      || !methodsAreKnown
      || typeof record.declarationAcceptedAt !== 'string'
    ) {
      return null
    }
    return record as unknown as StoredProfessionalApplication
  }
  catch {
    return null
  }
}

export function pendingApplicationRecord(applicant: ProfessionalApplicant, input: ProfessionalApplicationInput, now: Date): StoredProfessionalApplication {
  const submittedAt = now.toISOString()
  return {
    schemaVersion: PROFESSIONAL_APPLICATION_SCHEMA_VERSION,
    status: 'pending',
    submittedAt,
    email: applicant.email,
    firstName: input.firstName,
    lastName: input.lastName,
    businessName: input.businessName,
    professionalType: input.professionalType,
    postcode: input.postcode,
    methods: input.methods,
    instagram: input.instagram,
    website: input.website,
    declarationAcceptedAt: submittedAt,
  }
}

export function applicationMetafieldInput(customerId: string, record: StoredProfessionalApplication): { ownerId: string, namespace: string, key: string, type: string, value: string, compareDigest: null } {
  return {
    ownerId: customerId,
    namespace: PROFESSIONAL_APPLICATION_NAMESPACE,
    key: PROFESSIONAL_APPLICATION_KEY,
    type: PROFESSIONAL_APPLICATION_TYPE,
    value: JSON.stringify(record),
    compareDigest: null,
  }
}

export type ApplicationDecision =
  | { action: 'create', record: StoredProfessionalApplication }
  | { action: 'exists', status: ProfessionalApplicationStatus }
  | { action: 'invalid', fields: Record<string, string> }
  | { action: 'unreadable' }
  | { action: 'limited' }

export function decideProfessionalApplication(input: {
  applicant: ProfessionalApplicant
  body: unknown
  existing: string | null
  now: Date
  allowed: boolean
}): ApplicationDecision {
  if (!CUSTOMER_GID.test(input.applicant.id) || !EMAIL.test(input.applicant.email)) {
    return { action: 'unreadable' }
  }
  const submission = readProfessionalApplicationInput(input.body)
  if (!submission.ok) {
    return { action: 'invalid', fields: submission.fields }
  }
  if (input.existing === null) {
    if (!input.allowed) {
      return { action: 'limited' }
    }
    return { action: 'create', record: pendingApplicationRecord(input.applicant, submission.value, input.now) }
  }
  const stored = parseStoredProfessionalApplication(input.existing)
  if (!stored) {
    return { action: 'unreadable' }
  }
  return { action: 'exists', status: stored.status }
}
