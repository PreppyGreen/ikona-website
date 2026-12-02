import { customerRequest } from '../../../shared/shopify/clients'
import { shopifyReadiness } from '../../../shared/shopify/config'
import { CUSTOMER_PROFILE } from '../../../shared/shopify/documents'
import { ShopifyRequestError } from '../../../shared/shopify/errors'
import {
  allowApplicationAttempt,
  applicationMetafieldInput,
  applicationRequestIsSameOrigin,
  CUSTOMER_PROFESSIONAL_APPLICATION,
  decideProfessionalApplication,
  parseStoredProfessionalApplication,
  professionalAccountPanel,
  SET_PROFESSIONAL_APPLICATION,
  type ProfessionalApplicant,
  type ProfessionalApplicationView,
} from '../../../shared/shopify/professional-application'
import type { AccountResult } from './customer-account'
import { openCustomerSession } from './customer-account'
import type { AccountRequest } from './account-data'
import { queryAdmin } from './admin'
import { readProfessionalAccountSource } from './professional-access'

const attempts = new Map<string, number[]>()

function unavailable(cookies: AccountResult['cookies']): AccountResult {
  return { status: 503, body: { status: 'unavailable' }, cookies }
}

function siteOrigin(siteUrl: string): string {
  return siteUrl.replace(/\/$/, '')
}

function applicantFromProfile(value: unknown): ProfessionalApplicant | null {
  const customer = value && typeof value === 'object' ? (value as { customer?: unknown }).customer : null
  if (!customer || typeof customer !== 'object') {
    return null
  }
  const record = customer as { id?: unknown, emailAddress?: { emailAddress?: unknown }, firstName?: unknown, lastName?: unknown }
  const email = record.emailAddress?.emailAddress
  if (typeof record.id !== 'string' || typeof email !== 'string') {
    return null
  }
  return {
    id: record.id,
    email,
    firstName: typeof record.firstName === 'string' ? record.firstName : '',
    lastName: typeof record.lastName === 'string' ? record.lastName : '',
  }
}

async function signedInApplicant(input: AccountRequest): Promise<{ result: AccountResult, applicant: ProfessionalApplicant | null }> {
  const opened = await openCustomerSession(input)
  if (!opened.session) {
    return { result: opened.result, applicant: null }
  }
  const readiness = shopifyReadiness(input.env)
  if (!readiness.storeDomain) {
    return { result: unavailable(opened.result.cookies), applicant: null }
  }
  try {
    const profile = await customerRequest<unknown>({
      storeDomain: readiness.storeDomain,
      graphqlUrl: opened.session.graphqlUrl,
      accessToken: opened.session.accessToken,
      query: CUSTOMER_PROFILE,
      origin: siteOrigin(input.siteUrl),
      fetchImpl: input.fetchImpl,
    })
    const applicant = applicantFromProfile(profile.data)
    if (!applicant || (opened.session.customerId && opened.session.customerId !== applicant.id)) {
      return { result: unavailable(opened.result.cookies), applicant: null }
    }
    return { result: { ...opened.result, status: 200 }, applicant }
  }
  catch (error) {
    if (error instanceof ShopifyRequestError) {
      return { result: unavailable(opened.result.cookies), applicant: null }
    }
    throw error
  }
}

async function storedApplication(input: AccountRequest, customerId: string): Promise<string | null | 'unreadable'> {
  try {
    const result = await queryAdmin<{ customer?: { id?: string | null, metafield?: { type?: string | null, value?: string | null } | null } | null }>(
      input.env,
      CUSTOMER_PROFESSIONAL_APPLICATION,
      { id: customerId },
      input.fetchImpl,
    )
    const customer = result.data.customer
    if (!customer || customer.id !== customerId) {
      return 'unreadable'
    }
    if (!customer.metafield) {
      return null
    }
    if (customer.metafield.type !== 'json' || typeof customer.metafield.value !== 'string') {
      return 'unreadable'
    }
    return customer.metafield.value
  }
  catch (error) {
    if (error instanceof ShopifyRequestError) {
      return 'unreadable'
    }
    throw error
  }
}

export async function readProfessionalApplication(input: AccountRequest): Promise<AccountResult> {
  const signedIn = await signedInApplicant(input)
  if (!signedIn.applicant) {
    return signedIn.result
  }
  const account = await readProfessionalAccountSource({
    env: input.env,
    customerId: signedIn.applicant.id,
    fetchImpl: input.fetchImpl,
  })
  if (account.applicationGate === 'unreadable') {
    return unavailable(signedIn.result.cookies)
  }
  const status: ProfessionalApplicationView = account.applicationGate
  const panel = professionalAccountPanel({
    application: account.application,
    eligible: account.eligibility.eligible,
    eligibilityKnown: account.eligibility.eligible || account.eligibility.reason !== 'unreadable',
    companyName: account.companyName,
    locationName: account.eligibility.eligible ? account.eligibility.locationName : null,
    customerDecisionReason: account.customerDecisionReason,
  })
  return {
    status: 200,
    cookies: signedIn.result.cookies,
    body: {
      status,
      firstName: signedIn.applicant.firstName,
      lastName: signedIn.applicant.lastName,
      email: signedIn.applicant.email,
      panel,
    },
  }
}

export async function submitProfessionalApplication(input: AccountRequest & {
  body: unknown
  origin: string | null
  referer: string | null
  requestOrigin: string | null
}): Promise<AccountResult> {
  if (!applicationRequestIsSameOrigin(input.siteUrl, input.requestOrigin, input.origin, input.referer)) {
    return { status: 403, body: { status: 'forbidden' }, cookies: [] }
  }
  const signedIn = await signedInApplicant(input)
  if (!signedIn.applicant) {
    return signedIn.result
  }
  const existing = await storedApplication(input, signedIn.applicant.id)
  if (existing === 'unreadable') {
    return unavailable(signedIn.result.cookies)
  }
  const decision = decideProfessionalApplication({
    applicant: signedIn.applicant,
    body: input.body,
    existing,
    now: new Date(),
    allowed: true,
  })
  if (decision.action === 'create' && !allowApplicationAttempt(attempts, signedIn.applicant.id, Date.now())) {
    return { status: 429, body: { status: 'unavailable' }, cookies: signedIn.result.cookies }
  }
  if (decision.action === 'invalid') {
    return { status: 422, body: { fields: decision.fields }, cookies: signedIn.result.cookies }
  }
  if (decision.action === 'limited') {
    return { status: 429, body: { status: 'unavailable' }, cookies: signedIn.result.cookies }
  }
  if (decision.action === 'unreadable') {
    return unavailable(signedIn.result.cookies)
  }
  if (decision.action === 'exists') {
    return { status: 409, body: { status: decision.status }, cookies: signedIn.result.cookies }
  }
  try {
    const written = await queryAdmin<{ metafieldsSet?: { userErrors?: { code?: string }[] } }>(
      input.env,
      SET_PROFESSIONAL_APPLICATION,
      { metafields: [applicationMetafieldInput(signedIn.applicant.id, decision.record)] },
      input.fetchImpl,
    )
    const writeErrors = written.data.metafieldsSet?.userErrors ?? []
    if (!written.data.metafieldsSet || writeErrors.length > 0) {
      const current = await storedApplication(input, signedIn.applicant.id)
      const stored = typeof current === 'string' ? parseStoredProfessionalApplication(current) : null
      if (stored) {
        return { status: 409, body: { status: stored.status }, cookies: signedIn.result.cookies }
      }
      return unavailable(signedIn.result.cookies)
    }
  }
  catch (error) {
    if (error instanceof ShopifyRequestError) {
      return unavailable(signedIn.result.cookies)
    }
    throw error
  }
  const customerNumber = /^gid:\/\/shopify\/Customer\/(\d{1,20})$/.exec(signedIn.applicant.id)?.[1] ?? ''
  const { ensureReviewIndex } = await import('./professional-review-index')
  const reviewIndex = customerNumber
    ? await ensureReviewIndex({
      customerNumber,
      application: decision.record,
      request: async <T>(query: string, variables?: Record<string, unknown>) => (await queryAdmin<T>(input.env, query, variables, input.fetchImpl)).data,
    })
    : 'incomplete'
  return { status: 200, body: { status: 'pending', reviewIndex }, cookies: signedIn.result.cookies }
}
