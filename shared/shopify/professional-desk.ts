import { professionalEligibility, type ProfessionalEligibility } from './professional-access.ts'
import {
  EXTENSION_METHODS,
  PROFESSIONAL_APPLICATION_STATUSES,
  PROFESSIONAL_TYPES,
  type ProfessionalApplicationStatus,
  type StoredProfessionalApplication,
} from './professional-application.ts'

export const DESK_PAGE_SIZE = 25
export const PROFESSIONAL_MARKET_HANDLE = 'ikona-professional-uk'
export const PROFESSIONAL_MARKET_NAME = 'IKONA Professional UK'

export type DeskStatusFilter = 'all' | ProfessionalApplicationStatus

export interface DeskQueueRecord {
  customerNumber: string
  applicantName: string
  businessName: string
  email: string
  submittedAt: string
  status: ProfessionalApplicationStatus
}

export interface DeskQueuePage {
  source: 'fixture' | 'shopify' | 'index-not-provisioned'
  label: string | null
  counts: Record<ProfessionalApplicationStatus, number> | null
  records: DeskQueueRecord[]
  page: number
  pageCount: number
  pageSize: number
  filter: DeskStatusFilter
  search: string
  nextCursor: string | null
  refreshedAt: string | null
}

export interface DeskHistoryEntry {
  at: string
  label: string
}

export interface DeskAction {
  id: 'approve' | 'decline' | 'suspend' | 'reinstate' | 'reopen'
  label: string
  enabled: boolean
  reason: string
}

export interface DeskDetail {
  source: 'shopify' | 'fixture'
  authentication: 'staff' | 'local-preview' | 'fixture'
  label: string | null
  customerNumber: string
  adminUrl: string
  accountName: string | null
  accountEmail: string | null
  applicantName: string | null
  applicationEmail: string | null
  businessName: string | null
  professionalType: string | null
  postcode: string | null
  methods: string[]
  instagram: string | null
  website: string | null
  declarationAcceptedAt: string | null
  submittedAt: string | null
  applicationStatus: ProfessionalApplicationStatus | 'not-applied' | 'unreadable'
  verifiedAddress: string | null
  companyName: string | null
  locationName: string | null
  roleName: string | null
  extraRoles: number
  professionalMarket: string | null
  onProfessionalMarket: boolean | null
  pricingSummary: string
  eligibilitySummary: string
  storefrontSummary: string
  disagreement: string | null
  provisioning: string
  reviewRecord: string
  reviewIndexStatus: ProfessionalApplicationStatus | null
  internalNotes: string
  customerDecisionReason: string | null
  operationSummary: string | null
  history: DeskHistoryEntry[]
  actions: DeskAction[]
  customerBlock: DeskCustomerBlock
  customerDetails: CustomerDetailsSummary
}

export type DeskBadgeTone = 'success' | 'caution' | 'warning' | 'critical' | 'info' | 'neutral'

export interface DeskCustomerBlock {
  variant: 'active-professional' | 'pending' | 'summary'
  badge: string
  tone: DeskBadgeTone
  rows: Array<{ label: string, value: string }>
  actionLabel: string | null
  actionPath: string | null
}

export interface CustomerDetailsSummary {
  lines: Array<{ label: string, value: string }>
  actionLabel: string | null
}

const SHARED_ELIGIBILITY_SUMMARY = 'Product pricing, basket identity, and checkout preparation use this rule. Pending, declined, and suspended applications do not receive professional pricing. A check that cannot be confirmed fails closed.'

export interface DeskCompanyRole {
  companyName: string | null
  locationId: string | null
  locationName: string | null
  roleName: string | null
}

const ACTION_REASON = 'Unavailable in this read-only version. A staff session does not authorise a decision. Decision actions stay off until product pricing, basket identity, and checkout preparation share one eligibility rule and fail closed when eligibility cannot be confirmed.'

const ACTION_LABELS: Record<DeskAction['id'], string> = {
  approve: 'Approve application',
  decline: 'Decline application',
  suspend: 'Suspend professional access',
  reinstate: 'Reinstate professional access',
  reopen: 'Reopen declined application',
}

export function customerNumberFromId(id: string): string | null {
  const match = /^gid:\/\/shopify\/Customer\/(\d{1,20})$/.exec(id)
  return match?.[1] ?? null
}

export function customerIdFromNumber(value: string): string | null {
  if (!/^\d{1,20}$/.test(value)) {
    return null
  }
  return `gid://shopify/Customer/${value}`
}

export function customerAdminUrl(customerNumber: string): string {
  return `https://admin.shopify.com/store/ikona-development/customers/${customerNumber}`
}

export function parseDeskFilter(value: unknown): DeskStatusFilter {
  if (value === 'all') {
    return 'all'
  }
  return PROFESSIONAL_APPLICATION_STATUSES.find(status => status === value) ?? 'pending'
}

export function parseDeskPage(value: unknown): number {
  const page = typeof value === 'string' ? Number(value) : 1
  if (!Number.isInteger(page) || page < 1 || page > 100) {
    return 1
  }
  return page
}

export function parseDeskSearch(value: unknown): string {
  if (typeof value !== 'string') {
    return ''
  }
  return value.trim().replace(/\s+/g, ' ').slice(0, 80)
}

function countsOf(records: readonly DeskQueueRecord[]): Record<ProfessionalApplicationStatus, number> {
  const counts = { pending: 0, approved: 0, declined: 0, suspended: 0 }
  for (const record of records) {
    counts[record.status] += 1
  }
  return counts
}

export function deskStatusLabel(status: ProfessionalApplicationStatus | DeskDetail['applicationStatus'] | DeskStatusFilter): string {
  switch (status) {
    case 'pending':
      return 'Pending review'
    case 'approved':
      return 'Approved'
    case 'declined':
      return 'Declined'
    case 'suspended':
      return 'Suspended'
    case 'all':
      return 'All applications'
    case 'not-applied':
      return 'No application'
    case 'unreadable':
      return 'Could not be read'
    default:
      return 'Not recorded'
  }
}

export function deskStatusTone(status: ProfessionalApplicationStatus | DeskDetail['applicationStatus']): DeskBadgeTone {
  switch (status) {
    case 'pending':
      return 'caution'
    case 'approved':
      return 'success'
    case 'declined':
      return 'critical'
    case 'suspended':
      return 'warning'
    case 'not-applied':
      return 'info'
    default:
      return 'neutral'
  }
}

export function buildQueue(input: {
  source: DeskQueuePage['source']
  label: string | null
  records: readonly DeskQueueRecord[]
  filter: DeskStatusFilter
  search: string
  page: number
  refreshedAt?: string | null
}): DeskQueuePage {
  const counts = input.source === 'index-not-provisioned' ? null : countsOf(input.records)
  const needle = input.search.toLowerCase()
  const matched = [...input.records]
    .filter(record => input.filter === 'all' || record.status === input.filter)
    .filter(record => needle.length === 0 || `${record.applicantName} ${record.businessName} ${record.email}`.toLowerCase().includes(needle))
    .sort((left, right) => left.submittedAt.localeCompare(right.submittedAt) || left.customerNumber.localeCompare(right.customerNumber))
  const pageCount = Math.max(1, Math.ceil(matched.length / DESK_PAGE_SIZE))
  const page = Math.min(input.page, pageCount)
  const start = (page - 1) * DESK_PAGE_SIZE
  return {
    source: input.source,
    label: input.label,
    counts,
    records: matched.slice(start, start + DESK_PAGE_SIZE),
    page,
    pageCount,
    pageSize: DESK_PAGE_SIZE,
    filter: input.filter,
    search: input.search,
    nextCursor: null,
    refreshedAt: input.refreshedAt ?? null,
  }
}

export function unprovisionedQueue(filter: DeskStatusFilter, search: string): DeskQueuePage {
  return buildQueue({
    source: 'index-not-provisioned',
    label: null,
    records: [],
    filter,
    search,
    page: 1,
  })
}

function labelFor(value: string | null, options: readonly { value: string, label: string }[]): string | null {
  if (!value) {
    return null
  }
  return options.find(option => option.value === value)?.label ?? null
}

function action(id: DeskAction['id'], enabled: boolean): DeskAction {
  return { id, label: ACTION_LABELS[id], enabled, reason: enabled ? 'Confirm this decision before it is applied.' : ACTION_REASON }
}

function actionsFor(status: DeskDetail['applicationStatus'], enabled: boolean, only?: DeskAction['id']): DeskAction[] {
  const actions = status === 'pending'
    ? [action('approve', enabled), action('decline', enabled)]
    : status === 'approved'
      ? [action('suspend', enabled)]
      : status === 'declined'
        ? [action('reopen', enabled)]
        : status === 'suspended'
          ? [action('reinstate', enabled)]
          : []
  return only ? actions.filter(item => item.id === only) : actions
}

export function deskDetailFromApplication(input: {
  source: DeskDetail['source']
  authentication: DeskDetail['authentication']
  label: string | null
  customerNumber: string
  accountName: string | null
  accountEmail: string | null
  application: StoredProfessionalApplication | null
  applicationUnreadable: boolean
  roles: DeskCompanyRole[]
  rolesUnreadable: boolean
  marketName: string | null
  marketLocationIds: string[] | null
  reviewRecord: 'absent' | 'present' | 'unreadable'
  reviewIndexStatus?: ProfessionalApplicationStatus | null
  verifiedAddress?: string | null
  customerDecisionReason?: string | null
  internalNotes?: string | null
  operationSummary?: string | null
  historyEntries?: DeskHistoryEntry[]
  decisionsEnabled?: boolean
  onlyAction?: DeskAction['id']
}): DeskDetail {
  const application = input.application
  const status: DeskDetail['applicationStatus'] = input.applicationUnreadable
    ? 'unreadable'
    : application?.status ?? 'not-applied'
  const locations = new Map<string, { id: string, name: string }>()
  const orderingLocationIds: string[] = []
  for (const role of input.roles) {
    if (!role.locationId || !role.locationName) {
      continue
    }
    locations.set(role.locationId, { id: role.locationId, name: role.locationName })
    if (role.roleName && /^ordering\b/i.test(role.roleName)) {
      orderingLocationIds.push(role.locationId)
    }
  }
  const access = professionalEligibility({
    contacts: input.rolesUnreadable
      ? null
      : [{ companyName: input.roles[0]?.companyName ?? null, locations: [...locations.values()] }],
    applicationStatus: status === 'unreadable' ? 'unreadable' : status,
    marketLocationIds: input.marketLocationIds,
    orderingLocationIds: input.rolesUnreadable ? null : orderingLocationIds,
  })
  const uniqueLocations = [...locations.keys()]
  const marketIds = input.marketLocationIds
  const onMarket = input.rolesUnreadable || marketIds === null
    ? null
    : uniqueLocations.length === 1 && marketIds.includes(uniqueLocations[0]!)
  const primary = input.roles[0] ?? null
  const activeProfessional = access.eligible && status === 'not-applied'
  const pricingSummary = pricingSummaryFor(access, status, onMarket)
  const eligibilitySummary = eligibilitySummaryFor(access, status)
  const indexStatus = input.reviewIndexStatus ?? null
  const indexDisagreement = application && indexStatus && indexStatus !== application.status
    ? `The review record says ${deskStatusLabel(indexStatus)}, while the customer application says ${deskStatusLabel(application.status)}. The customer application remains authoritative.`
    : null
  const disagreement = indexDisagreement
  const businessLabel = primary?.companyName || application?.businessName || 'Not recorded'
  const customerBlock: DeskCustomerBlock = activeProfessional
    ? {
        variant: 'active-professional',
        badge: 'Professional access active',
        tone: 'success',
        rows: [
          { label: 'Business', value: businessLabel },
          { label: 'Company location', value: primary?.locationName || 'Not recorded' },
          { label: 'Professional pricing entitlement', value: 'Entitled' },
          { label: 'Application', value: 'Not required' },
        ],
        actionLabel: 'View professional account',
        actionPath: `/admin/professionals/${input.customerNumber}`,
      }
    : status === 'pending'
      ? {
          variant: 'pending',
          badge: 'Pending review',
          tone: 'caution',
          rows: [
            { label: 'Business', value: application?.businessName || 'Not recorded' },
            { label: 'Submitted', value: formatDeskTimestamp(application?.submittedAt ?? null) },
          ],
          actionLabel: 'Review application',
          actionPath: `/admin/professionals/${input.customerNumber}`,
        }
      : {
          variant: 'summary',
          badge: deskStatusLabel(status),
          tone: deskStatusTone(status),
          rows: [
            ...(businessLabel !== 'Not recorded' ? [{ label: 'Business', value: businessLabel }] : []),
          ],
          actionLabel: application ? 'Review application' : null,
          actionPath: application ? `/admin/professionals/${input.customerNumber}` : null,
        }
  const history: DeskHistoryEntry[] = []
  if (application) {
    history.push({ at: application.declarationAcceptedAt, label: 'Declaration accepted' })
    history.push({ at: application.submittedAt, label: 'Application submitted' })
  }
  return {
    source: input.source,
    authentication: input.authentication,
    label: input.label,
    customerNumber: input.customerNumber,
    adminUrl: customerAdminUrl(input.customerNumber),
    accountName: input.accountName,
    accountEmail: input.accountEmail,
    applicantName: application ? `${application.firstName} ${application.lastName}` : null,
    applicationEmail: application?.email ?? null,
    businessName: application?.businessName ?? null,
    professionalType: labelFor(application?.professionalType ?? null, PROFESSIONAL_TYPES),
    postcode: application?.postcode ?? null,
    methods: (application?.methods ?? []).map(method => labelFor(method, EXTENSION_METHODS)).filter((method): method is string => method !== null),
    instagram: application?.instagram ?? null,
    website: application?.website ?? null,
    declarationAcceptedAt: application?.declarationAcceptedAt ?? null,
    submittedAt: application?.submittedAt ?? null,
    applicationStatus: status,
    verifiedAddress: input.verifiedAddress ?? null,
    companyName: primary?.companyName ?? null,
    locationName: primary?.locationName ?? null,
    roleName: primary?.roleName ?? null,
    extraRoles: Math.max(0, input.roles.length - 1),
    professionalMarket: input.marketName,
    onProfessionalMarket: onMarket,
    pricingSummary,
    eligibilitySummary,
    storefrontSummary: SHARED_ELIGIBILITY_SUMMARY,
    disagreement,
    provisioning: input.operationSummary ?? 'Not started. No company, location, contact, or role is created from this desk.',
    reviewRecord: input.reviewRecord === 'present'
      ? (indexDisagreement
          ? 'The private review record does not match the customer application.'
          : 'The private review record matches this application.')
      : input.reviewRecord === 'unreadable'
        ? 'The review record could not be read. The customer application remains visible.'
        : status === 'not-applied'
          ? 'No application is stored, so no review record is required.'
          : 'No review record exists. The customer application remains visible, and its audit history has not been stored.',
    reviewIndexStatus: indexStatus,
    internalNotes: input.internalNotes ?? (input.reviewRecord === 'present'
      ? 'Internal notes stay on the private review record.'
      : 'No internal notes are stored. They are not written on the customer application.'),
    customerDecisionReason: input.customerDecisionReason ?? null,
    operationSummary: input.operationSummary ?? null,
    history: [...history, ...(input.historyEntries ?? [])],
    actions: actionsFor(status, input.decisionsEnabled === true, input.onlyAction),
    customerBlock,
    customerDetails: customerDetailsFor({
      status,
      access,
      businessName: application?.businessName || primary?.companyName || 'Not recorded',
      companyName: primary?.companyName || 'Not recorded',
      locationName: primary?.locationName || 'Not recorded',
      submittedAt: application?.submittedAt ?? null,
      hasApplication: Boolean(application),
    }),
  }
}

function pricingSummaryFor(access: ProfessionalEligibility, status: DeskDetail['applicationStatus'], onMarket: boolean | null): string {
  if (!access.eligible && access.reason === 'unreadable') {
    return 'A professional price could not be confirmed from this read.'
  }
  if (access.eligible && status === 'not-applied') {
    return 'Professional pricing entitlement is active for this existing professional. This page does not display a price.'
  }
  if (access.eligible && status === 'approved') {
    return onMarket
      ? 'The location is on the professional market. A contextual price was not read on this page.'
      : 'The application is approved. A contextual price was not read on this page.'
  }
  if (access.eligible) {
    return 'Professional pricing was confirmed by Shopify for this location. This page does not display a price.'
  }
  return 'Professional pricing is not active.'
}

function eligibilitySummaryFor(access: ProfessionalEligibility, status: DeskDetail['applicationStatus']): string {
  if (access.eligible && status === 'not-applied') {
    return 'Professional access active.'
  }
  if (!access.eligible && access.reason === 'unreadable') {
    return 'Professional access could not be confirmed from this read.'
  }
  if (status === 'not-applied') {
    return 'No professional application is stored.'
  }
  if (status === 'approved' && access.eligible) {
    return 'Application approved.'
  }
  if (status === 'approved') {
    return 'Application approved. Professional access is not active.'
  }
  if (status === 'pending' || status === 'declined' || status === 'suspended') {
    return `${deskStatusLabel(status)}. Professional access is not active.`
  }
  return 'Professional access is not active.'
}

function customerDetailsFor(input: {
  status: DeskDetail['applicationStatus']
  access: ProfessionalEligibility
  businessName: string
  companyName: string
  locationName: string
  submittedAt: string | null
  hasApplication: boolean
}): CustomerDetailsSummary {
  if (input.access.eligible && input.status === 'not-applied') {
    return {
      lines: [
        { label: 'Professional access', value: 'Active' },
        { label: 'Company name', value: input.companyName },
        { label: 'Company location', value: input.locationName },
        { label: 'Professional pricing', value: 'Verified professional pricing eligibility' },
      ],
      actionLabel: 'View the professional account',
    }
  }
  if (input.status === 'pending') {
    return {
      lines: [
        { label: 'Application status', value: 'Pending review' },
        { label: 'Business name', value: input.businessName },
        { label: 'Submission date', value: formatDeskTimestamp(input.submittedAt) },
        { label: 'Professional pricing', value: 'Not active' },
      ],
      actionLabel: 'Open the professional application',
    }
  }
  if (input.status === 'not-applied') {
    return {
      lines: [
        { label: 'Application', value: 'No professional application' },
        { label: 'Professional access', value: !input.access.eligible && input.access.reason === 'unreadable' ? 'Not confirmed' : 'Not active' },
      ],
      actionLabel: null,
    }
  }
  return {
    lines: [
      { label: 'Application status', value: deskStatusLabel(input.status) },
      { label: 'Professional pricing', value: input.access.eligible ? 'Verified professional pricing eligibility' : 'Not active' },
    ],
    actionLabel: input.hasApplication ? 'Open the professional application' : null,
  }
}

export function formatDeskTimestamp(value: string | null): string {
  if (!value) {
    return 'Not recorded'
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return 'Not recorded'
  }
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/London',
  }).format(date)
}

export function fixtureQueueRecords(): DeskQueueRecord[] {
  return Array.from({ length: 26 }, (_, index) => {
    const number = String(index + 1).padStart(2, '0')
    return {
      customerNumber: `900000${number}`,
      applicantName: `Fixture Applicant ${number}`,
      businessName: `Fixture Salon ${number}`,
      email: `fixture-${number}@example.com`,
      submittedAt: new Date(Date.UTC(2026, 0, index + 1, 9, 0, 0)).toISOString(),
      status: 'pending',
    }
  })
}

export function fixtureDetail(kind: 'missing-review' | 'disagreement' | 'eligible' | 'empty'): DeskDetail {
  const base = {
    source: 'fixture' as const,
    authentication: 'fixture' as const,
    label: 'Fixture. This is not a live Shopify customer.',
    customerNumber: '90000001',
    reviewRecord: 'absent' as const,
    marketName: PROFESSIONAL_MARKET_NAME,
    marketLocationIds: ['gid://shopify/CompanyLocation/1'],
    rolesUnreadable: false,
    applicationUnreadable: false,
    accountEmail: 'fixture@example.com',
  }
  if (kind === 'eligible') {
    return deskDetailFromApplication({
      ...base,
      accountName: 'Fixture Professional',
      application: null,
      roles: [{ companyName: 'Fixture Salon', locationId: 'gid://shopify/CompanyLocation/1', locationName: 'Fixture Salon UK', roleName: 'Ordering only' }],
    })
  }
  if (kind === 'empty') {
    return deskDetailFromApplication({
      ...base,
      accountName: 'Fixture Customer',
      application: null,
      roles: [],
      marketLocationIds: [],
    })
  }
  const application: StoredProfessionalApplication = {
    schemaVersion: 1,
    status: kind === 'disagreement' ? 'pending' : 'pending',
    submittedAt: '2026-12-02T08:25:32.619Z',
    email: 'fixture@example.com',
    firstName: 'Fixture',
    lastName: 'Applicant',
    businessName: 'Fixture Salon',
    professionalType: 'salon-owner',
    postcode: 'SW1A 1AA',
    methods: ['genius-wefts', 'nano-extensions'],
    instagram: null,
    website: null,
    declarationAcceptedAt: '2026-12-02T08:25:32.619Z',
  }
  return deskDetailFromApplication({
    ...base,
    accountName: 'Fixture Customer',
    application,
    roles: kind === 'disagreement'
      ? [{ companyName: 'Fixture Salon', locationId: 'gid://shopify/CompanyLocation/1', locationName: 'Fixture Salon UK', roleName: 'Ordering only' }]
      : [],
  })
}
