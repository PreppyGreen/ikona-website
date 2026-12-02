import { describe, expect, it } from 'vitest'
import { pendingApplicationRecord, type ProfessionalApplicant } from '../../shared/shopify/professional-application'
import {
  advanceOperation,
  appendAudit,
  cataloguePricesConfirmed,
  claimWasLost,
  completeDecision,
  customerIsProtected,
  decisionAuditEntry,
  decisionMetafieldValue,
  externalIdSearch,
  DECISION_LEASE_MS,
  GENIUS_WEFT_PROFESSIONAL_AMOUNTS,
  GENIUS_WEFT_RETAIL_AMOUNTS,
  heldMarketLock,
  idleMarketLock,
  interruptOperation,
  locationRetention,
  marketLockMove,
  marketMembershipPlan,
  marketRemovalPlan,
  marketStillContains,
  nextDecisionStage,
  operationObservation,
  parseDecisionApplication,
  prepareDecision,
  professionalPriceObserved,
  singleExternalMatch,
  type DecisionApplication,
} from '../../shared/shopify/professional-decision'

const applicant: ProfessionalApplicant = {
  id: 'gid://shopify/Customer/100',
  email: 'salon@example.com',
  firstName: 'Ada',
  lastName: 'Example',
}

const operationId = '11111111-1111-4111-8111-111111111111'
const otherOperation = '22222222-2222-4222-8222-222222222222'
const now = '2026-12-02T15:00:00.000Z'
const later = new Date(Date.parse(now) + DECISION_LEASE_MS + 1_000).toISOString()

function pending(): DecisionApplication {
  const stored = pendingApplicationRecord(applicant, {
    firstName: 'Ada',
    lastName: 'Example',
    businessName: 'Example Salon',
    professionalType: 'salon-owner',
    postcode: 'SW1A 1AA',
    methods: ['genius-wefts'],
    instagram: null,
    website: null,
  }, new Date(now))
  return { ...stored, customerDecisionReason: null, verifiedAddress: null, operation: null, provision: null }
}

const address = { address1: '1 Test Lane', city: 'London', postcode: 'SW1A 1AA', countryCode: 'GB' as const }

function variant(sku: string, retailAmount: string, contextualAmount: string) {
  return { sku, retailAmount, contextualAmount, currencyCode: 'GBP' }
}

describe('professional decision claims', () => {
  it('refuses the accepted development customers', () => {
    expect(customerIsProtected({ id: 'gid://shopify/Customer/29602650685770', email: 'other@example.com' })).toBe(true)
    expect(customerIsProtected({ id: 'gid://shopify/Customer/100', email: 'professional@ikonahair.com' })).toBe(true)
    expect(customerIsProtected({ id: 'gid://shopify/Customer/100', email: 'salon@example.com' })).toBe(false)
  })

  it('starts one approval and keeps a second request from replacing it', () => {
    const started = prepareDecision(pending(), {
      action: 'approve',
      now,
      reviewerId: '165258985802',
      operationId,
      address,
      customerReason: null,
    })
    expect(started.kind).toBe('start')
    if (started.kind !== 'start') {
      return
    }
    expect(started.application.operation?.stage).toBe('claimed')
    expect(decisionMetafieldValue(started.application)).not.toContain('internal')
    const active = prepareDecision(started.application, {
      action: 'approve',
      now,
      reviewerId: '165258985802',
      operationId: otherOperation,
      address,
      customerReason: null,
    })
    expect(active).toMatchObject({ kind: 'conflict' })
  })

  it('resumes one interrupted operation and rejects a different action', () => {
    const started = prepareDecision(pending(), {
      action: 'approve',
      now,
      reviewerId: '165258985802',
      operationId,
      address,
      customerReason: null,
    })
    if (started.kind !== 'start' || !started.application.operation) {
      throw new Error('expected a claim')
    }
    const advanced = advanceOperation(started.application, now, 'company', { companyId: 'gid://shopify/Company/9' })
    const interrupted = advanced ? interruptOperation(advanced, now) : null
    expect(operationObservation(interrupted?.operation ?? null, Date.parse(now))).toBe('interrupted')
    expect(interrupted?.operation?.companyId).toBe('gid://shopify/Company/9')
    const other = prepareDecision(interrupted!, {
      action: 'decline',
      now,
      reviewerId: '165258985802',
      operationId: otherOperation,
      address: null,
      customerReason: 'Not this time.',
    })
    expect(other.kind).toBe('refuse')
    const resumed = prepareDecision(interrupted!, {
      action: 'approve',
      now: later,
      reviewerId: '165258985802',
      operationId: otherOperation,
      address,
      customerReason: null,
    })
    expect(resumed.kind).toBe('resume')
    if (resumed.kind === 'resume') {
      expect(resumed.application.operation?.operationId).toBe(operationId)
      expect(resumed.application.operation?.companyId).toBe('gid://shopify/Company/9')
    }
  })

  it('treats a stale heartbeat as interrupted without clearing the claim', () => {
    const started = prepareDecision(pending(), {
      action: 'decline',
      now,
      reviewerId: '165258985802',
      operationId,
      address: null,
      customerReason: 'We could not confirm the business.',
    })
    if (started.kind !== 'start') {
      throw new Error('expected a claim')
    }
    expect(operationObservation(started.application.operation, Date.parse(later))).toBe('interrupted')
    expect(started.application.operation).not.toBeNull()
  })

  it('does not treat a retail amount as a professional price', () => {
    expect(professionalPriceObserved('375.00', { amount: '375.00', currencyCode: 'GBP' }).ok).toBe(false)
    expect(professionalPriceObserved('375.00', { amount: '337.50', currencyCode: 'GBP' })).toEqual({ ok: true, amount: '337.50', currency: 'GBP' })
    expect(professionalPriceObserved('375.00', { amount: '337.5', currencyCode: 'GBP' })).toEqual({ ok: true, amount: '337.5', currency: 'GBP' })
    expect(professionalPriceObserved('375.00', { amount: '337.50', currencyCode: 'USD' }).ok).toBe(false)
  })

  it('quotes an external id so a neighbouring customer is not searched as a match', () => {
    expect(externalIdSearch('ikona-customer-29620304576842')).toBe('external_id:"ikona-customer-29620304576842"')
    expect(externalIdSearch('ikona-customer-29620304576842" OR external_id:"other')).toBeNull()
  })

  it('keeps every market location when one more is added', () => {
    const plan = marketMembershipPlan({
      ids: ['gid://shopify/CompanyLocation/1', 'gid://shopify/CompanyLocation/2'],
      truncated: false,
    }, 'gid://shopify/CompanyLocation/3')
    expect(plan).toEqual({
      ok: true,
      add: true,
      requiredIds: ['gid://shopify/CompanyLocation/1', 'gid://shopify/CompanyLocation/2', 'gid://shopify/CompanyLocation/3'],
    })
    expect(marketMembershipPlan({ ids: ['gid://shopify/CompanyLocation/1'], truncated: true }, 'gid://shopify/CompanyLocation/2')).toEqual({ ok: false, reason: 'truncated' })
    expect(marketStillContains({
      ids: ['gid://shopify/CompanyLocation/1', 'gid://shopify/CompanyLocation/3'],
      truncated: false,
    }, ['gid://shopify/CompanyLocation/1', 'gid://shopify/CompanyLocation/2'])).toBe(false)
  })

  it('removes one dedicated location and keeps every other market location', () => {
    const plan = marketRemovalPlan({
      ids: ['gid://shopify/CompanyLocation/1', 'gid://shopify/CompanyLocation/2', 'gid://shopify/CompanyLocation/3'],
      truncated: false,
    }, 'gid://shopify/CompanyLocation/2')
    expect(plan).toEqual({
      ok: true,
      remove: true,
      remainingIds: ['gid://shopify/CompanyLocation/1', 'gid://shopify/CompanyLocation/3'],
    })
    expect(marketRemovalPlan({
      ids: ['gid://shopify/CompanyLocation/1'],
      truncated: false,
    }, 'gid://shopify/CompanyLocation/9')).toEqual({
      ok: true,
      remove: false,
      remainingIds: ['gid://shopify/CompanyLocation/1'],
    })
    expect(marketRemovalPlan({ ids: ['gid://shopify/CompanyLocation/1'], truncated: true }, 'gid://shopify/CompanyLocation/1')).toEqual({ ok: false, reason: 'truncated' })
  })

  it('keeps a shared or unmanaged location in the professional market', () => {
    expect(locationRetention({
      customerNumber: '29620304576842',
      externalId: 'ikona-customer-29620304576842-location',
      otherOrderingContacts: 0,
      contactsReadable: true,
    })).toBe('remove')
    expect(locationRetention({
      customerNumber: '29620304576842',
      externalId: 'ikona-customer-29620304576842-location',
      otherOrderingContacts: 1,
      contactsReadable: true,
    })).toBe('shared')
    expect(locationRetention({
      customerNumber: '29620304576842',
      externalId: 'salon-uk',
      otherOrderingContacts: 0,
      contactsReadable: true,
    })).toBe('unmanaged')
    expect(locationRetention({
      customerNumber: '29620304576842',
      externalId: 'ikona-customer-29620304576842-location',
      otherOrderingContacts: 0,
      contactsReadable: false,
    })).toBe('unreadable')
    expect(nextDecisionStage('suspend', 'role')).toBe('market')
    expect(nextDecisionStage('suspend', 'price')).toBe('recorded')
  })

  it('accepts Shopify professional and retail catalogue amounts only when they match the variant', () => {
    const professional = [
      variant('IK-GW-20-001', '375.00', '337.50'),
      variant('IK-GW-22-001', '425.00', '382.50'),
      variant('IK-GW-24-001', '475.00', '427.50'),
    ]
    const retail = [
      variant('IK-GW-20-001', '375.00', '375.00'),
      variant('IK-GW-22-001', '425.00', '425.00'),
      variant('IK-GW-24-001', '475.00', '475.00'),
    ]
    expect(cataloguePricesConfirmed(professional, GENIUS_WEFT_PROFESSIONAL_AMOUNTS, 'professional')).toEqual({ ok: true, amount: '337.50', currency: 'GBP' })
    expect(cataloguePricesConfirmed(retail, GENIUS_WEFT_PROFESSIONAL_AMOUNTS, 'professional').ok).toBe(false)
    expect(cataloguePricesConfirmed(retail, GENIUS_WEFT_RETAIL_AMOUNTS, 'retail')).toEqual({ ok: true, amount: '375.00', currency: 'GBP' })
    expect(cataloguePricesConfirmed(professional, GENIUS_WEFT_RETAIL_AMOUNTS, 'retail').ok).toBe(false)
  })

  it('lets one operation hold the market lock and makes the other wait', () => {
    expect(marketLockMove(idleMarketLock(), operationId, '100', Date.parse(now))).toBe('acquire')
    const held = heldMarketLock(operationId, '100', now)
    expect(marketLockMove(held, operationId, '100', Date.parse(now))).toBe('proceed')
    expect(marketLockMove(held, otherOperation, '200', Date.parse(now))).toBe('wait')
    expect(marketLockMove(held, otherOperation, '200', Date.parse(later))).toBe('acquire')
  })

  it('recognises a lost compare-and-set and a single external id', () => {
    expect(claimWasLost(['STALE_OBJECT'])).toBe(true)
    expect(claimWasLost(['INVALID_VALUE'])).toBe(false)
    expect(singleExternalMatch(['one'], false)).toBe('one')
    expect(singleExternalMatch(['one', 'two'], false)).toBe('stop')
    expect(singleExternalMatch(['one'], true)).toBe('stop')
    expect(nextDecisionStage('approve', 'claimed')).toBe('company')
    expect(nextDecisionStage('decline', 'claimed')).toBe('recorded')
  })

  it('round-trips the claim and records the reviewer without internal notes', () => {
    const started = prepareDecision(pending(), {
      action: 'approve',
      now,
      reviewerId: '165258985802',
      operationId,
      address,
      customerReason: null,
    })
    if (started.kind !== 'start') {
      throw new Error('expected a claim')
    }
    const parsed = parseDecisionApplication(decisionMetafieldValue(started.application))
    expect(parsed?.operation?.reviewerId).toBe('165258985802')
    expect(parsed?.verifiedAddress).toEqual(address)
    const completed = completeDecision(started.application, now, 'approved', null)
    expect(completed?.operation).toBeNull()
    expect(completed?.status).toBe('approved')
    const audit = appendAudit(null, decisionAuditEntry({
      at: now,
      action: 'approve',
      reviewerId: '165258985802',
      previousStatus: 'pending',
      newStatus: 'approved',
      operationId,
      stage: 'recorded',
      outcome: 'completed',
      priceAmount: '337.50',
      priceCurrency: 'GBP',
    }))
    expect(audit).toContain('165258985802')
    expect(audit).not.toContain('internal note')
  })
})
