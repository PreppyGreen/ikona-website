import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildQueue, deskDetailFromApplication, deskStatusLabel, fixtureDetail, fixtureQueueRecords, unprovisionedQueue } from '../../shared/shopify/professional-desk'
import { claimOperation, externalIdRecovery, reviewIndexMutation, reviewIndexRecovery, reviewQueueQuery } from '../../shared/shopify/professional-review'
import type { StoredProfessionalApplication } from '../../shared/shopify/professional-application'

const application: StoredProfessionalApplication = {
  schemaVersion: 1,
  status: 'pending',
  submittedAt: '2026-12-02T08:25:32.619Z',
  declarationAcceptedAt: '2026-12-02T08:25:32.619Z',
  email: 'applicant@example.com',
  firstName: 'Alexandra',
  lastName: 'Montague',
  businessName: 'Example Salon',
  professionalType: 'salon-owner',
  postcode: 'SW1A 1AA',
  methods: ['genius-wefts'],
  instagram: null,
  website: null,
}

describe('professional review desk', () => {
  it('does not scan customers to build the queue', () => {
    const source = readFileSync('server/services/shopify/professional-desk.ts', 'utf8')
    expect(source).not.toContain('customers(')
    expect(unprovisionedQueue('pending', '').records).toEqual([])
    expect(unprovisionedQueue('pending', '').counts).toBeNull()
  })

  it('filters, searches, and pages the oldest pending applications first', () => {
    const records = fixtureQueueRecords()
    records[0] = { ...records[0]!, status: 'approved', applicantName: 'Later Approved' }
    const page = buildQueue({ source: 'fixture', label: 'Fixture', records, filter: 'pending', search: 'fixture-02', page: 1 })
    expect(page.counts?.pending).toBe(25)
    expect(page.records).toHaveLength(1)
    expect(page.records[0]?.email).toBe('fixture-02@example.com')
    const oldest = buildQueue({ source: 'fixture', label: null, records, filter: 'pending', search: '', page: 1 })
    expect(oldest.records[0]?.submittedAt < oldest.records[1]!.submittedAt).toBe(true)
    expect(oldest.pageCount).toBe(1)
  })

  it('withholds pricing for a pending application that already has a company role', () => {
    const detail = deskDetailFromApplication({
      source: 'fixture',
      authentication: 'fixture',
      label: null,
      customerNumber: '1',
      accountName: 'Test Customer',
      accountEmail: 'hello@example.com',
      application,
      applicationUnreadable: false,
      roles: [{ companyName: 'Example Salon', locationId: 'gid://shopify/CompanyLocation/1', locationName: 'Example UK', roleName: 'Ordering only' }],
      rolesUnreadable: false,
      marketName: 'IKONA Professional UK',
      marketLocationIds: ['gid://shopify/CompanyLocation/1'],
      reviewRecord: 'absent',
    })
    expect(detail.applicationStatus).toBe('pending')
    expect(detail.disagreement).toBeNull()
    expect(detail.pricingSummary).toBe('Professional pricing is not active.')
    expect(detail.eligibilitySummary).toBe('Pending review. Professional access is not active.')
    expect(detail.customerDetails.lines).toEqual([
      { label: 'Application status', value: 'Pending review' },
      { label: 'Business name', value: 'Example Salon' },
      { label: 'Submission date', value: expect.stringContaining('2026') },
      { label: 'Professional pricing', value: 'Not active' },
    ])
    expect(detail.customerDetails.actionLabel).toBe('Open the professional application')
    expect(detail.customerBlock).toMatchObject({
      variant: 'pending',
      badge: 'Pending review',
      actionLabel: 'Review application',
    })
    expect(detail.customerBlock.rows).toEqual([
      { label: 'Business', value: 'Example Salon' },
      { label: 'Submitted', value: expect.stringContaining('2026') },
    ])
    expect(detail.actions.every(action => action.enabled === false)).toBe(true)
    expect(deskStatusLabel(detail.applicationStatus)).toBe('Pending review')
    expect(detail.applicationStatus).toBe('pending')
    expect(detail.verifiedAddress).toBeNull()
    expect(detail.customerDecisionReason).toBeNull()
    expect(detail.reviewRecord).toContain('No review record')
    expect(detail.adminUrl).toBe('https://admin.shopify.com/store/ikona-development/customers/1')
  })

  it('identifies an existing professional who has not applied', () => {
    const detail = fixtureDetail('eligible')
    expect(detail.applicationStatus).toBe('not-applied')
    expect(detail.eligibilitySummary).toBe('Professional access active.')
    expect(detail.eligibilitySummary).not.toContain('unapproved')
    expect(detail.customerBlock).toMatchObject({
      variant: 'active-professional',
      badge: 'Professional access active',
      actionLabel: 'View professional account',
    })
    expect(detail.customerBlock.rows).toEqual([
      { label: 'Business', value: 'Fixture Salon' },
      { label: 'Company location', value: 'Fixture Salon UK' },
      { label: 'Professional pricing entitlement', value: 'Entitled' },
      { label: 'Application', value: 'Not required' },
    ])
    expect(detail.actions).toEqual([])
    expect(detail.customerDetails.lines.map(line => line.value)).toEqual([
      'Active',
      'Fixture Salon',
      'Fixture Salon UK',
      'Verified professional pricing eligibility',
    ])
  })

  it('shows no professional application when the customer is not eligible', () => {
    const detail = fixtureDetail('empty')
    expect(detail.customerDetails).toEqual({
      lines: [
        { label: 'Application', value: 'No professional application' },
        { label: 'Professional access', value: 'Not active' },
      ],
      actionLabel: null,
    })
    expect(detail.actions).toEqual([])
  })

  it('repairs the review index from the customer application without scanning customers', () => {
    expect(reviewQueueQuery('pending', 'Acceptance')).toContain('fields.status:pending')
    expect(reviewQueueQuery('pending', 'Acceptance')).not.toContain('customers')
    expect(reviewIndexRecovery({ applicationStatus: 'pending', indexStatus: null })).toBe('create-index')
    expect(reviewIndexRecovery({ applicationStatus: 'pending', indexStatus: 'pending' })).toBe('match')
    expect(reviewIndexRecovery({ applicationStatus: 'pending', indexStatus: 'approved' })).toBe('align-index')
    expect(reviewIndexRecovery({ applicationStatus: null, indexStatus: null })).toBe('leave-absent')
    expect(reviewIndexRecovery({ applicationStatus: null, indexStatus: 'pending' })).toBe('orphan-index')
    const created = reviewIndexMutation({ customerNumber: '1', application, existingStatus: null })
    expect(created.action).toBe('create')
    expect(created.fields.find(field => field.key === 'submitted_at')?.value).toBe(application.submittedAt)
    expect(created.fields.some(field => field.key === 'internal_notes' || field.key === 'audit' && field.value.includes('notes'))).toBe(false)
    expect(created.fields.find(field => field.key === 'audit')?.value).toContain('index-created')
    const repeat = reviewIndexMutation({ customerNumber: '1', application, existingStatus: 'pending' })
    expect(repeat).toEqual({ action: 'skip', fields: [] })
    const aligned = reviewIndexMutation({ customerNumber: '1', application, existingStatus: 'approved' })
    expect(aligned).toEqual({ action: 'align', fields: [{ key: 'status', value: 'pending' }] })
    const service = readFileSync('server/services/shopify/professional-application.ts', 'utf8')
    expect(service).toContain('ensureReviewIndex')
    expect(service).not.toContain('customers(')
  })

  it('stops recovery when an external ID is ambiguous', () => {
    expect(externalIdRecovery(0, false)).toBe('missing')
    expect(externalIdRecovery(1, false)).toBe('resume')
    expect(externalIdRecovery(2, false)).toBe('stop')
    expect(externalIdRecovery(1, true)).toBe('stop')
    expect(claimOperation({ state: 'idle', action: null, operationId: null }, 'approve', 'op-1').ok).toBe(true)
    expect(claimOperation({ state: 'open', action: 'approve', operationId: 'op-1' }, 'approve', 'op-2')).toMatchObject({ ok: false, reason: 'busy' })
  })
})
