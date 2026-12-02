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
  source: 'fixture' | 'index-not-provisioned'
  label: string | null
  counts: Record<ProfessionalApplicationStatus, number> | null
  records: DeskQueueRecord[]
  page: number
  pageCount: number
  pageSize: number
  filter: DeskStatusFilter
  search: string
}

export interface DeskHistoryEntry {
  at: string
  label: string
}

export interface DeskAction {
  id: 'approve' | 'decline' | 'suspend' | 'reinstate' | 'reopen'
  label: string
  enabled: false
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
  verifiedAddress: null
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
  internalNotes: string
  customerDecisionReason: null
  history: DeskHistoryEntry[]
  actions: DeskAction[]
}

export interface DeskCompanyRole {
  companyName: string | null
  locationId: string | null
  locationName: string | null
  roleName: string | null
}

const ACTION_REASON = 'This action is unavailable while the desk is read-only. A staff session alone does not authorise a decision.'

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

export function buildQueue(input: {
  source: DeskQueuePage['source']
  label: string | null
  records: readonly DeskQueueRecord[]
  filter: DeskStatusFilter
  search: string
  page: number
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

function action(id: DeskAction['id']): DeskAction {
  return { id, label: ACTION_LABELS[id], enabled: false, reason: ACTION_REASON }
}

function actionsFor(status: DeskDetail['applicationStatus']): DeskAction[] {
  if (status === 'pending') {
    return [action('approve'), action('decline')]
  }
  if (status === 'approved') {
    return [action('suspend')]
  }
  if (status === 'declined') {
    return [action('reopen')]
  }
  if (status === 'suspended') {
    return [action('reinstate')]
  }
  return []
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
}): DeskDetail {
  const application = input.application
  const status: DeskDetail['applicationStatus'] = input.applicationUnreadable
    ? 'unreadable'
    : application?.status ?? 'not-applied'
  const locationIds = input.roles.map(role => role.locationId).filter((id): id is string => Boolean(id))
  const uniqueLocations = [...new Set(locationIds)]
  const marketIds = input.marketLocationIds
  const onMarket = input.rolesUnreadable || marketIds === null
    ? null
    : uniqueLocations.length === 1 && marketIds.includes(uniqueLocations[0]!)
  const primary = input.roles[0] ?? null
  const storefrontEligible = !input.rolesUnreadable && uniqueLocations.length === 1
  const withheld = status === 'pending' || status === 'declined' || status === 'suspended'
  let pricingSummary = 'Retail. Professional pricing has not been granted.'
  let eligibilitySummary = 'This customer has not applied.'
  if (input.rolesUnreadable || status === 'unreadable' || onMarket === null) {
    pricingSummary = 'Professional pricing could not be confirmed from this read.'
    eligibilitySummary = 'Shopify eligibility could not be read. Pricing fails closed.'
  }
  else if (withheld) {
    pricingSummary = 'Retail. A pending, declined, or suspended application never receives professional pricing, even when a company role exists.'
    eligibilitySummary = storefrontEligible
      ? 'A company role exists, but this application is not approved. Professional pricing is withheld.'
      : 'This application is not approved, and there is no professional location.'
  }
  else if (status === 'approved') {
    pricingSummary = onMarket
      ? 'The location is on the professional market. A buyer-context price was not read, so pricing fails closed until that price is confirmed.'
      : 'The application is approved, but the Shopify professional arrangement is not confirmed. Pricing fails closed.'
    eligibilitySummary = pricingSummary
  }
  else if (status === 'not-applied' && storefrontEligible && onMarket) {
    pricingSummary = 'This is an existing verified professional. No application is required. This read has not displayed a buyer-context price.'
    eligibilitySummary = 'Existing verified professional. This is not an unapproved applicant.'
  }
  else if (status === 'not-applied' && uniqueLocations.length > 1) {
    pricingSummary = 'Retail. More than one company location was found, so pricing fails closed.'
    eligibilitySummary = 'Shopify eligibility is ambiguous.'
  }
  const disagreement = withheld && storefrontEligible
    ? 'The current storefront rule treats one company location as eligible. This desk withholds professional pricing because the application is not approved.'
    : null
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
    verifiedAddress: null,
    companyName: primary?.companyName ?? null,
    locationName: primary?.locationName ?? null,
    roleName: primary?.roleName ?? null,
    extraRoles: Math.max(0, input.roles.length - 1),
    professionalMarket: input.marketName,
    onProfessionalMarket: onMarket,
    pricingSummary,
    eligibilitySummary,
    storefrontSummary: input.rolesUnreadable
      ? 'The current storefront rule could not read company locations.'
      : storefrontEligible
        ? 'The current storefront rule treats exactly one company location as eligible. It does not yet check the application status.'
        : uniqueLocations.length > 1
          ? 'The current storefront rule fails closed when there are several company locations.'
          : 'The current storefront rule returns retail when there is no company location.',
    disagreement,
    provisioning: 'Not started. No company, location, contact, or role is created from this desk.',
    reviewRecord: input.reviewRecord === 'present'
      ? 'A private review record exists.'
      : input.reviewRecord === 'unreadable'
        ? 'The review record could not be read. The customer application remains visible.'
        : 'No review record exists. The customer application remains visible, and its audit history has not been stored.',
    internalNotes: input.reviewRecord === 'present'
      ? 'Internal notes stay on the private review record.'
      : 'No internal notes are stored. They are not written on the customer application.',
    customerDecisionReason: null,
    history,
    actions: actionsFor(status),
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
