import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { professionalAccountSource } from '../../server/services/shopify/professional-access'
import {
  allowApplicationAttempt,
  applicationMetafieldInput,
  applicationRequestIsSameOrigin,
  decideProfessionalApplication,
  parseStoredProfessionalApplication,
  pendingApplicationRecord,
  professionalAccountPanel,
  professionalDecisionReason,
  PROFESSIONAL_APPLICATION_ACCESS,
  readProfessionalApplicationInput,
  EXTENSION_METHODS,
  SET_PROFESSIONAL_APPLICATION,
  type ProfessionalApplicant,
} from '../../shared/shopify/professional-application'

const applicant: ProfessionalApplicant = {
  id: 'gid://shopify/Customer/5770',
  email: 'hello@ikonahair.com',
  firstName: '',
  lastName: '',
}

const validBody = {
  firstName: 'Ava',
  lastName: 'Stone',
  email: 'intruder@example.com',
  status: 'approved',
  customerId: 'gid://shopify/Customer/1498',
  companyLocationId: 'gid://shopify/CompanyLocation/1',
  price: '10.00',
  businessName: 'Stone Studio',
  professionalType: 'independent-stylist',
  postcode: 'sw1a1aa',
  methods: ['invisi-tapes', 'genius-wefts'],
  instagram: 'ikonahairuk',
  website: '',
  declaration: true,
}

describe('professional application', () => {
  it('keeps the metafield private to staff and the customer read', () => {
    expect(PROFESSIONAL_APPLICATION_ACCESS).toEqual({
      admin: 'MERCHANT_READ',
      storefront: 'NONE',
      customerAccount: 'READ',
    })
    expect(SET_PROFESSIONAL_APPLICATION).toContain('metafieldsSet')
    expect(SET_PROFESSIONAL_APPLICATION).not.toContain('company')
    expect(SET_PROFESSIONAL_APPLICATION).not.toContain('price')
  })

  it('rejects a guest-shaped body and a missing declaration', () => {
    const result = readProfessionalApplicationInput({ declaration: false })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.fields.firstName).toBeTruthy()
      expect(result.fields.declaration).toMatch(/hair extension professional/)
    }
  })

  it('stores a pending application for the authenticated customer and ignores a supplied status', () => {
    const decision = decideProfessionalApplication({
      applicant,
      body: validBody,
      existing: null,
      now: new Date('2026-12-01T18:00:00.000Z'),
      allowed: true,
    })
    expect(decision.action).toBe('create')
    if (decision.action !== 'create') {
      return
    }
    expect(decision.record.status).toBe('pending')
    expect(decision.record.email).toBe('hello@ikonahair.com')
    expect(decision.record.postcode).toBe('SW1A 1AA')
    expect(decision.record.instagram).toBe('@ikonahairuk')
    expect(decision.record.submittedAt).toBe('2026-12-01T18:00:00.000Z')
    expect(JSON.stringify(decision.record)).not.toContain('companyLocationId')
    expect(JSON.stringify(decision.record)).not.toContain('1498')
    expect(JSON.stringify(decision.record)).not.toContain('intruder')
    const input = applicationMetafieldInput(applicant.id, decision.record)
    expect(input.ownerId).toBe(applicant.id)
    expect(input.namespace).toBe('$app:ikona')
    expect(input.key).toBe('professional_application')
    expect(input.compareDigest).toBeNull()
    expect(EXTENSION_METHODS.map(method => method.label)).toEqual(['Wefts', 'Nano rings', 'Tape-ins'])
  })

  it('does not replace a review decision or a malformed application', () => {
    const existing = pendingApplicationRecord(applicant, {
      firstName: 'Ava',
      lastName: 'Stone',
      businessName: 'Stone Studio',
      professionalType: 'salon-owner',
      postcode: 'SW1A 1AA',
      methods: ['genius-wefts'],
      instagram: null,
      website: null,
    }, new Date('2026-12-01T12:00:00.000Z'))
    existing.status = 'approved'
    const decision = decideProfessionalApplication({
      applicant,
      body: validBody,
      existing: JSON.stringify(existing),
      now: new Date('2026-12-01T18:00:00.000Z'),
      allowed: true,
    })
    expect(decision).toEqual({ action: 'exists', status: 'approved' })
    expect(decideProfessionalApplication({
      applicant,
      body: validBody,
      existing: '{"status":"pending"}',
      now: new Date(),
      allowed: true,
    }).action).toBe('unreadable')
    expect(parseStoredProfessionalApplication('not-json')).toBeNull()
  })

  it('limits repeated attempts and rejects another site', () => {
    const store = new Map<string, number[]>()
    const now = Date.now()
    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect(allowApplicationAttempt(store, applicant.id, now)).toBe(true)
    }
    expect(allowApplicationAttempt(store, applicant.id, now)).toBe(false)
    expect(applicationRequestIsSameOrigin('https://localhost:3000', 'http://127.0.0.1:3001', 'https://evil.example', null)).toBe(false)
    expect(applicationRequestIsSameOrigin('https://localhost:3000', 'http://127.0.0.1:3001', 'https://localhost:3000', null)).toBe(true)
    expect(applicationRequestIsSameOrigin('https://localhost:3000', 'http://127.0.0.1:3001', 'http://127.0.0.1:3001', null)).toBe(true)
    expect(applicationRequestIsSameOrigin('https://localhost:3000', null, null, 'https://localhost:3000/professionals/apply')).toBe(true)
  })

  it('keeps the review fixture out of production and away from live customers', () => {
    const fixture = readFileSync('app/pages/professionals/review.vue', 'utf8')
    expect(fixture).toContain('if (!import.meta.dev)')
    expect(fixture).toContain('statusCode: 404')
    expect(fixture).toContain('example.com')
    expect(fixture).not.toContain('ikonahair.com')
  })

  it('shows an existing professional without an application or a price', () => {
    const panel = professionalAccountPanel({
      application: null,
      eligible: true,
      eligibilityKnown: true,
      companyName: 'Fixture Salon',
      locationName: 'Fixture Salon UK',
      customerDecisionReason: null,
    })
    expect(panel.mode).toBe('active')
    expect(panel.body).toBe('Your professional access is active. You do not need to submit an application.')
    expect(panel.href).toBe('/collections/hair-extensions')
    expect(panel.label).toBe('Explore the professional collection')
    expect(panel.details.map(line => [line.label, line.value])).toEqual([
      ['Professional pricing', 'Active'],
      ['Application', 'Not required'],
      ['Business', 'Fixture Salon'],
      ['Company location', 'Fixture Salon UK'],
    ])
    expect(JSON.stringify(panel)).not.toContain('£')
    expect(JSON.stringify(panel)).not.toContain('verifiedAddress')
  })

  it('shows the submitted application without staff fields', () => {
    const application = pendingApplicationRecord(applicant, {
      firstName: 'Ava',
      lastName: 'Stone',
      businessName: 'Stone Studio',
      professionalType: 'independent-stylist',
      postcode: 'SW1A 1AA',
      methods: ['genius-wefts'],
      instagram: '@stonestudio',
      website: null,
    }, new Date('2026-12-02T08:25:00.000Z'))
    const pending = professionalAccountPanel({
      application,
      eligible: false,
      eligibilityKnown: true,
      companyName: null,
      locationName: null,
      customerDecisionReason: null,
    })
    expect(pending.mode).toBe('submitted')
    expect(pending.body).toBe('Your application is currently under review.')
    expect(pending.href).toBe('/professionals/apply')
    expect(pending.label).toBe('View your application')
    expect(pending.support).toBe(false)
    expect(pending.details.slice(0, 2)).toEqual([
      { label: 'Application status', value: 'Pending review' },
      { label: 'Professional pricing', value: 'Not active' },
    ])
    expect(pending.details).toContainEqual({ label: 'Submitted', value: '2 Dec 2026' })
    expect(pending.details.map(line => line.label)).not.toContain('Decision')

    const declined = professionalAccountPanel({
      application: { ...application, status: 'declined' },
      eligible: false,
      eligibilityKnown: true,
      companyName: null,
      locationName: null,
      customerDecisionReason: professionalDecisionReason('We could not confirm the business details.'),
    })
    expect(declined.body).toBe('Unfortunately, we were unable to approve your application.')
    expect(declined.support).toBe(true)
    expect(declined.href).toBe('')
    expect(declined.details).toContainEqual({ label: 'Decision', value: 'We could not confirm the business details.' })
    expect(professionalDecisionReason('Internal <note>')).toBeNull()

    const approved = professionalAccountPanel({
      application: { ...application, status: 'approved' },
      eligible: true,
      eligibilityKnown: true,
      companyName: 'Stone Studio',
      locationName: 'Stone Studio UK',
      customerDecisionReason: null,
    })
    expect(approved.body).toBe('Your application has been approved and your professional pricing is now active.')
    expect(approved.href).toBe('/collections/hair-extensions')
    expect(approved.details.slice(0, 3)).toEqual([
      { label: 'Application status', value: 'Approved' },
      { label: 'Professional pricing', value: 'Active' },
      { label: 'Company location', value: 'Stone Studio UK' },
    ])

    const ineligible = professionalAccountPanel({
      application: { ...application, status: 'approved' },
      eligible: false,
      eligibilityKnown: true,
      companyName: 'Stone Studio',
      locationName: 'Stone Studio UK',
      customerDecisionReason: null,
    })
    expect(ineligible.body).toBe('Your application has been approved, but your professional pricing is not currently active. Please contact us for assistance.')
    expect(ineligible.support).toBe(true)
    expect(ineligible.details).toContainEqual({ label: 'Professional pricing', value: 'Not active' })
    expect(ineligible.details.map(line => line.value)).not.toContain('Stone Studio UK')

    const suspended = professionalAccountPanel({
      application: { ...application, status: 'suspended' },
      eligible: false,
      eligibilityKnown: true,
      companyName: 'Stone Studio',
      locationName: 'Stone Studio UK',
      customerDecisionReason: professionalDecisionReason('Please contact us about this decision.'),
    })
    expect(suspended.body).toBe('Your professional access is currently unavailable. Please contact us for assistance.')
    expect(suspended.support).toBe(true)
    expect(suspended.details).toContainEqual({ label: 'Professional pricing', value: 'Not active' })
    expect(suspended.details).toContainEqual({ label: 'Decision', value: 'Please contact us about this decision.' })
    expect(suspended.details.map(line => line.value)).not.toContain('Stone Studio UK')
    expect(JSON.stringify(suspended)).not.toContain('internalNotes')
  })

  it('keeps staff fields out of the account source', () => {
    const stored = pendingApplicationRecord({ ...applicant, email: 'ava.stone@example.com' }, {
      firstName: 'Ava',
      lastName: 'Stone',
      businessName: 'Stone Studio',
      professionalType: 'salon-owner',
      postcode: 'SW1A 1AA',
      methods: ['nano-extensions'],
      instagram: null,
      website: null,
    }, new Date('2026-12-02T08:25:00.000Z'))
    const value = JSON.stringify({
      ...stored,
      customerDecisionReason: 'We could not confirm the business details.',
      verifiedAddress: { address1: '1 Acceptance Lane' },
      operation: { operationId: 'secret-operation' },
      provision: { internalNotes: 'Staff only' },
    })
    const source = professionalAccountSource({
      customer: {
        id: 'gid://shopify/Customer/1',
        metafield: { type: 'json', value },
        companyContactProfiles: [{
          company: { name: 'Stone Studio' },
          roleAssignments: {
            pageInfo: { hasNextPage: false },
            nodes: [{ role: { name: 'Ordering only' }, companyLocation: { id: 'gid://shopify/CompanyLocation/1', name: 'Stone Studio UK' } }],
          },
        }],
      },
      markets: {
        pageInfo: { hasNextPage: false },
        nodes: [{
          handle: 'ikona-professional-uk',
          conditions: {
            companyLocationsCondition: {
              companyLocations: { pageInfo: { hasNextPage: false }, nodes: [{ id: 'gid://shopify/CompanyLocation/1' }] },
            },
          },
        }],
      },
    })
    expect(source.applicationGate).toBe('pending')
    expect(source.eligibility).toEqual({ eligible: false, reason: 'withheld' })
    expect(source.customerDecisionReason).toBe('We could not confirm the business details.')
    expect(JSON.stringify(source.application)).not.toContain('verifiedAddress')
    expect(JSON.stringify(source.application)).not.toContain('secret-operation')
    expect(JSON.stringify(source.application)).not.toContain('Staff only')
    expect(JSON.stringify(source.application)).not.toContain('Acceptance Lane')
  })

  it('does not grant eligibility or change a basket from the application service', () => {
    const service = readFileSync('server/services/shopify/professional-application.ts', 'utf8')
    expect(service).not.toContain('companyCreate')
    expect(service).not.toContain('companyLocation')
    expect(service).not.toContain('cartCreate')
    expect(service).not.toContain('professionalEligibility')
    expect(service).toContain('eligible: account.eligibility.eligible')
    expect(service).not.toContain('price')
  })
})
