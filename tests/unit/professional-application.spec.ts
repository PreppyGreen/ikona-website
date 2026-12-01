import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  allowApplicationAttempt,
  applicationMetafieldInput,
  applicationRequestIsSameOrigin,
  decideProfessionalApplication,
  parseStoredProfessionalApplication,
  pendingApplicationRecord,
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
    expect(fixture).toContain('example.com')
    expect(fixture).not.toContain('ikonahair.com')
  })

  it('does not grant eligibility or change a basket from the application service', () => {
    const service = readFileSync('server/services/shopify/professional-application.ts', 'utf8')
    expect(service).not.toContain('companyCreate')
    expect(service).not.toContain('companyLocation')
    expect(service).not.toContain('cartCreate')
    expect(service).not.toContain('professionalEligibility')
    expect(service).not.toContain('price')
  })
})
