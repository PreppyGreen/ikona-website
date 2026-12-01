import { createHash } from 'node:crypto'
import { customerRequest, discoverCustomerGraphql, discoverOpenId, fetchJsonWebKeySet, postTokenRequest } from '../../../shared/shopify/clients'
import { shopifyReadiness, type ShopifyEnv } from '../../../shared/shopify/config'
import { CUSTOMER_COMPANY_CONTACTS, CUSTOMER_IDENTITY, CUSTOMER_PROFILE } from '../../../shared/shopify/documents'
import { parseCompanyContacts, professionalEligibility, type ProfessionalEligibility } from '../../../shared/shopify/professional'
import { ShopifyRequestError } from '../../../shared/shopify/errors'
import {
  accountDevUiEnabled,
  assessCallback,
  callbackIssuerMatches,
  authorizationCodeBody,
  buildAuthorizationUrl,
  buildLogoutUrl,
  createOpaqueValue,
  createPkcePair,
  readTokenSet,
  refreshTokenBody,
  safeReturnPath,
  verifyIdToken,
} from '../../../shared/shopify/oauth'
import {
  clearedAuthCookies,
  decryptPayload,
  loginCookies,
  readCustomerSession,
  readLoginTransaction,
  sessionCookies,
  sessionCookieSizes,
  sessionFitsHeaderBudget,
  type CustomerSession,
  type PlannedCookie,
} from '../../../shared/shopify/session'
import type { CustomerIdentityQuery, CustomerProfileQuery } from '../../../shared/shopify/types'
import { isPinnedCustomerGraphqlUrl } from '../../../shared/shopify/endpoints'

export interface AccountResult {
  status: number
  body: Record<string, unknown>
  cookies: PlannedCookie[]
  redirect?: string
}

function notConfigured(missing: string[]): AccountResult {
  return { status: 503, body: { status: 'not-configured', missing }, cookies: [] }
}

function siteOrigin(siteUrl: string): string {
  return siteUrl.replace(/\/$/, '')
}

const refreshFlights = new Map<string, Promise<ReturnType<typeof readTokenSet>>>()

function singleFlightRefresh(refreshToken: string, task: () => Promise<ReturnType<typeof readTokenSet>>): Promise<ReturnType<typeof readTokenSet>> {
  const key = createHash('sha256').update(refreshToken).digest('base64url')
  const existing = refreshFlights.get(key)
  if (existing) {
    return existing
  }
  const flight = task().finally(() => {
    if (refreshFlights.get(key) === flight) {
      refreshFlights.delete(key)
    }
  })
  refreshFlights.set(key, flight)
  return flight
}

export async function beginCustomerLogin(env: ShopifyEnv, siteUrl: string, returnTo?: string, devUi = false, fetchImpl?: typeof fetch): Promise<AccountResult> {
  const readiness = shopifyReadiness(env)
  if (!readiness.storeDomain || !readiness.customer) {
    return notConfigured(readiness.missing)
  }
  const openId = await discoverOpenId(readiness.storeDomain, fetchImpl)
  const pkce = createPkcePair()
  const state = createOpaqueValue()
  const nonce = createOpaqueValue()
  const redirectUri = `${siteOrigin(siteUrl)}/account/callback`
  return {
    status: 302,
    body: { status: 'redirect' },
    redirect: buildAuthorizationUrl({
      authorizationEndpoint: openId.authorizationEndpoint,
      clientId: env.NUXT_SHOPIFY_CUSTOMER_CLIENT_ID!.trim(),
      redirectUri,
      state,
      nonce,
      challenge: pkce.challenge,
    }),
    cookies: loginCookies({ state, verifier: pkce.verifier, nonce, returnPath: safeReturnPath(returnTo, devUi) }, env.NUXT_SHOPIFY_SESSION_KEY!.trim()),
  }
}

export async function completeCustomerLogin(input: {
  env: ShopifyEnv
  siteUrl: string
  query: Record<string, string | string[] | undefined>
  stateCookie?: string
  pkceCookie?: string
  devUi?: boolean
  fetchImpl?: typeof fetch
}): Promise<AccountResult> {
  const readiness = shopifyReadiness(input.env)
  if (!readiness.storeDomain || !readiness.customer) {
    return notConfigured(readiness.missing)
  }
  const key = input.env.NUXT_SHOPIFY_SESSION_KEY!.trim()
  const transaction = readLoginTransaction(input.stateCookie, input.pkceCookie, key, input.devUi === true)
  const assessment = assessCallback(input.query, transaction?.state)
  if (!assessment.ok || !transaction) {
    return {
      status: 400,
      body: { status: 'rejected', reason: assessment.ok ? 'state' : assessment.reason },
      cookies: clearedAuthCookies(),
    }
  }
  const origin = siteOrigin(input.siteUrl)
  const openId = await discoverOpenId(readiness.storeDomain, input.fetchImpl)
  if (!callbackIssuerMatches(assessment.issuer, openId)) {
    return { status: 400, body: { status: 'rejected', reason: 'issuer' }, cookies: clearedAuthCookies() }
  }
  const graphqlUrl = await discoverCustomerGraphql(readiness.storeDomain, input.fetchImpl)
  const tokenBody = await postTokenRequest({
    url: openId.tokenEndpoint,
    body: authorizationCodeBody({
      clientId: input.env.NUXT_SHOPIFY_CUSTOMER_CLIENT_ID!.trim(),
      redirectUri: `${origin}/account/callback`,
      code: assessment.code,
      verifier: transaction.verifier,
    }),
    origin,
    secrets: [assessment.code, transaction.verifier],
    fetchImpl: input.fetchImpl,
  })
  const tokens = readTokenSet(tokenBody)
  const keys = await fetchJsonWebKeySet(openId.jwksUri, readiness.storeDomain, input.fetchImpl)
  const verified = tokens?.idToken
    ? verifyIdToken({
        idToken: tokens.idToken,
        keys: keys.keys,
        issuer: openId.issuer,
        audience: input.env.NUXT_SHOPIFY_CUSTOMER_CLIENT_ID!.trim(),
        nonce: transaction.nonce,
      })
    : { ok: false as const, reason: 'signature' as const }
  if (!tokens || !verified.ok) {
    return { status: 400, body: { status: 'rejected', reason: verified.ok ? 'signature' : verified.reason }, cookies: clearedAuthCookies() }
  }
  const identified = await customerRequest<CustomerIdentityQuery>({
    storeDomain: readiness.storeDomain,
    graphqlUrl,
    accessToken: tokens.accessToken,
    query: CUSTOMER_IDENTITY,
    origin,
    fetchImpl: input.fetchImpl,
  })
  const customerId = identified.data.customer?.id ?? null
  if (!customerId) {
    return { status: 401, body: { status: 'rejected', reason: 'customer' }, cookies: clearedAuthCookies() }
  }
  const session: CustomerSession = {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    idToken: tokens.idToken,
    expiresAt: Date.now() + tokens.expiresIn * 1000,
    customerId,
    graphqlUrl,
  }
  const cookies = [
    ...sessionCookies(session, key),
    { name: 'ikona_oauth_state', value: '', maxAge: 0 },
    { name: 'ikona_pkce', value: '', maxAge: 0 },
  ]
  const budget = sessionFitsHeaderBudget(cookies)
  const sizes = sessionCookieSizes(cookies)
  if (!budget.fits || sizes.some(cookie => !cookie.withinBrowserLimit)) {
    return {
      status: 500,
      body: { status: 'rejected', reason: 'header-budget', bytes: budget.bytes, limit: budget.limit, cookies: sizes },
      cookies: clearedAuthCookies(),
    }
  }
  return {
    status: 302,
    body: { status: 'signed-in', headerBytes: budget.bytes, headerLimit: budget.limit, cookies: sizes },
    redirect: `${origin}${transaction.returnPath}`,
    cookies,
  }
}

export async function refreshCustomerSession(input: {
  env: ShopifyEnv
  siteUrl: string
  cookies: { session?: string, refresh?: string, idToken?: string, customer?: string }
  force?: boolean
  fetchImpl?: typeof fetch
}): Promise<AccountResult> {
  const readiness = shopifyReadiness(input.env)
  const storeDomain = readiness.storeDomain
  if (!storeDomain || !readiness.customer) {
    return notConfigured(readiness.missing)
  }
  const key = input.env.NUXT_SHOPIFY_SESSION_KEY!.trim()
  const current = readCustomerSession(input.cookies, key)
  if (!current) {
    return { status: 401, body: { status: 'signed-out' }, cookies: clearedAuthCookies() }
  }
  let session = current
  if (input.force || session.expiresAt <= Date.now()) {
    const refreshToken = session.refreshToken
    if (!refreshToken) {
      return { status: 401, body: { status: 'reauthenticate' }, cookies: clearedAuthCookies() }
    }
    const expiredAccessToken = session.accessToken
    const tokens = await singleFlightRefresh(refreshToken, async () => {
      const openId = await discoverOpenId(storeDomain, input.fetchImpl)
      const tokenBody = await postTokenRequest({
        url: openId.tokenEndpoint,
        body: refreshTokenBody(input.env.NUXT_SHOPIFY_CUSTOMER_CLIENT_ID!.trim(), refreshToken),
        origin: siteOrigin(input.siteUrl),
        secrets: [refreshToken, expiredAccessToken],
        fetchImpl: input.fetchImpl,
      })
      return readTokenSet(tokenBody)
    })
    if (!tokens) {
      return { status: 401, body: { status: 'reauthenticate' }, cookies: clearedAuthCookies() }
    }
    session = {
      ...session,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken ?? session.refreshToken,
      idToken: tokens.idToken || session.idToken,
      expiresAt: Date.now() + tokens.expiresIn * 1000,
    }
  }
  if (!isPinnedCustomerGraphqlUrl(session.graphqlUrl, storeDomain)) {
    throw new ShopifyRequestError('Shopify Customer Account API is not on the pinned version', {
      status: 0,
      requestId: null,
      codes: ['VERSION'],
    })
  }
  const identified = await customerRequest<CustomerIdentityQuery>({
    storeDomain,
    graphqlUrl: session.graphqlUrl,
    accessToken: session.accessToken,
    query: CUSTOMER_IDENTITY,
    origin: siteOrigin(input.siteUrl),
    fetchImpl: input.fetchImpl,
  })
  const customerId = identified.data.customer?.id ?? null
  if (!customerId) {
    return { status: 401, body: { status: 'signed-out' }, cookies: clearedAuthCookies() }
  }
  const accessTokenRotated = session.accessToken !== current.accessToken
  const refreshTokenRotated = session.refreshToken !== current.refreshToken
  const cookies = session.expiresAt === current.expiresAt ? [] : sessionCookies({ ...session, customerId }, key)
  const budget = sessionFitsHeaderBudget(sessionCookies({ ...session, customerId }, key))
  if (!budget.fits) {
    return {
      status: 500,
      body: { status: 'rejected', reason: 'header-budget', bytes: budget.bytes, limit: budget.limit },
      cookies: clearedAuthCookies(),
    }
  }
  return {
    status: 200,
    body: {
      status: 'signed-in',
      customerId,
      expiresAt: new Date(session.expiresAt).toISOString(),
      refreshAvailable: session.refreshToken !== null,
      accessTokenRotated,
      refreshTokenRotated,
      headerBytes: budget.bytes,
      headerLimit: budget.limit,
      withinHeaderBudget: budget.fits,
    },
    cookies,
  }
}

export interface PublicCustomerProfile {
  label: string
  firstName: string | null
  lastName: string | null
  email: string | null
  addressCount: number
  orderCount: number
}

export function displayCustomerId(id: string): string {
  const tail = id.replace(/\D/g, '').slice(-4)
  return tail.length > 0 ? `Customer ending ${tail}` : 'Customer'
}

export function mapCustomerProfile(data: CustomerProfileQuery): PublicCustomerProfile | null {
  const customer = data.customer
  if (!customer?.id) {
    return null
  }
  return {
    label: displayCustomerId(customer.id),
    firstName: customer.firstName,
    lastName: customer.lastName,
    email: customer.emailAddress?.emailAddress ?? null,
    addressCount: customer.addresses.nodes.length,
    orderCount: customer.orders.nodes.length,
  }
}

export async function openCustomerSession(input: {
  env: ShopifyEnv
  siteUrl: string
  cookies: { session?: string, refresh?: string, idToken?: string, customer?: string }
  fetchImpl?: typeof fetch
}): Promise<{ result: AccountResult, session: CustomerSession | null }> {
  const result = await refreshCustomerSession(input)
  if (result.body.status !== 'signed-in') {
    return { result, session: null }
  }
  const key = input.env.NUXT_SHOPIFY_SESSION_KEY!.trim()
  const issued = (name: string) => result.cookies.find(cookie => cookie.name === name && cookie.maxAge > 0)?.value
  const session = readCustomerSession({
    session: issued('ikona_session') || input.cookies.session,
    refresh: issued('ikona_refresh') || input.cookies.refresh,
    idToken: issued('ikona_id_token') || input.cookies.idToken,
    customer: issued('ikona_customer') || input.cookies.customer,
  }, key)
  return { result, session }
}

export async function readProfessionalEligibility(input: {
  env: ShopifyEnv
  siteUrl: string
  session: CustomerSession
  fetchImpl?: typeof fetch
}): Promise<ProfessionalEligibility> {
  const readiness = shopifyReadiness(input.env)
  if (!readiness.storeDomain) {
    return { eligible: false, reason: 'unreadable' }
  }
  try {
    const contacts = await customerRequest<unknown>({
      storeDomain: readiness.storeDomain,
      graphqlUrl: input.session.graphqlUrl,
      accessToken: input.session.accessToken,
      query: CUSTOMER_COMPANY_CONTACTS,
      origin: siteOrigin(input.siteUrl),
      fetchImpl: input.fetchImpl,
    })
    return professionalEligibility(parseCompanyContacts(contacts.data))
  }
  catch {
    return { eligible: false, reason: 'unreadable' }
  }
}

export function publicProfessionalStatus(eligibility: ProfessionalEligibility): { eligible: boolean, reason: string, locationName: string | null } {
  return {
    eligible: eligibility.eligible,
    reason: eligibility.eligible ? 'shopify' : eligibility.reason,
    locationName: eligibility.eligible ? eligibility.locationName : null,
  }
}

export async function readDevelopmentAccount(input: {
  env: ShopifyEnv
  siteUrl: string
  cookies: { session?: string, refresh?: string, idToken?: string, customer?: string }
  fetchImpl?: typeof fetch
}): Promise<AccountResult> {
  const opened = await openCustomerSession(input)
  if (!opened.session) {
    return opened.result
  }
  const readiness = shopifyReadiness(input.env)
  const active = opened.session
  if (!readiness.storeDomain) {
    return { status: 401, body: { status: 'signed-out' }, cookies: clearedAuthCookies() }
  }
  const profile = await customerRequest<CustomerProfileQuery>({
    storeDomain: readiness.storeDomain,
    graphqlUrl: active.graphqlUrl,
    accessToken: active.accessToken,
    query: CUSTOMER_PROFILE,
    origin: siteOrigin(input.siteUrl),
    fetchImpl: input.fetchImpl,
  })
  const customer = mapCustomerProfile(profile.data)
  if (!customer) {
    return { status: 401, body: { status: 'signed-out' }, cookies: clearedAuthCookies() }
  }
  const professional = publicProfessionalStatus(await readProfessionalEligibility({
    env: input.env,
    siteUrl: input.siteUrl,
    session: active,
    fetchImpl: input.fetchImpl,
  }))
  const issuedValue = (name: string, incoming: string | undefined) => {
    const replacement = opened.result.cookies.find(cookie => cookie.name === name && cookie.maxAge > 0)
    return replacement?.value || incoming || ''
  }
  const sessionValue = issuedValue('ikona_session', input.cookies.session)
  const refreshValue = issuedValue('ikona_refresh', input.cookies.refresh)
  const idTokenValue = issuedValue('ikona_id_token', input.cookies.idToken)
  const customerValue = issuedValue('ikona_customer', input.cookies.customer)
  const sizes = sessionCookieSizes([
    { name: 'ikona_session', value: sessionValue, maxAge: sessionValue ? 1 : 0 },
    { name: 'ikona_refresh', value: refreshValue, maxAge: refreshValue ? 1 : 0 },
    { name: 'ikona_id_token', value: idTokenValue, maxAge: idTokenValue ? 1 : 0 },
    { name: 'ikona_customer', value: customerValue, maxAge: customerValue ? 1 : 0 },
  ])
  return {
    status: 200,
    body: {
      status: 'signed-in',
      customer,
      professional,
      expiresAt: new Date(active.expiresAt).toISOString(),
      expiresInSeconds: Math.max(0, Math.floor((active.expiresAt - Date.now()) / 1000)),
      refreshAvailable: active.refreshToken !== null,
      cookies: sizes,
      headerBytes: opened.result.body.headerBytes,
      headerLimit: opened.result.body.headerLimit,
      withinHeaderBudget: opened.result.body.withinHeaderBudget,
    },
    cookies: opened.result.cookies,
  }
}

export function accountDevUiFromConfig(environment: string | undefined, flag: unknown): boolean {
  return accountDevUiEnabled(environment, flag)
}

export async function endCustomerSession(input: {
  env: ShopifyEnv
  siteUrl: string
  idTokenCookie?: string
  fetchImpl?: typeof fetch
}): Promise<AccountResult> {
  const readiness = shopifyReadiness(input.env)
  const cookies = clearedAuthCookies()
  if (!readiness.storeDomain || !readiness.customer || !input.idTokenCookie) {
    return { status: 302, body: { status: 'signed-out' }, cookies, redirect: `${siteOrigin(input.siteUrl)}/` }
  }
  const key = input.env.NUXT_SHOPIFY_SESSION_KEY!.trim()
  const idToken = decryptPayload<unknown>(input.idTokenCookie, key)
  if (typeof idToken !== 'string' || !idToken) {
    return { status: 302, body: { status: 'signed-out' }, cookies, redirect: `${siteOrigin(input.siteUrl)}/` }
  }
  try {
    const openId = await discoverOpenId(readiness.storeDomain, input.fetchImpl)
    return {
      status: 302,
      body: { status: 'signed-out' },
      cookies,
      redirect: buildLogoutUrl(openId.endSessionEndpoint, idToken, `${siteOrigin(input.siteUrl)}/`),
    }
  }
  catch {
    return { status: 302, body: { status: 'signed-out' }, cookies, redirect: `${siteOrigin(input.siteUrl)}/` }
  }
}
