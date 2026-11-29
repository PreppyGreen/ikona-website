import { customerRequest, discoverCustomerGraphql, discoverOpenId, postTokenRequest } from '../../../shared/shopify/clients'
import { shopifyReadiness, type ShopifyEnv } from '../../../shared/shopify/config'
import { CUSTOMER_IDENTITY } from '../../../shared/shopify/documents'
import { ShopifyRequestError } from '../../../shared/shopify/errors'
import {
  assessCallback,
  authorizationCodeBody,
  buildAuthorizationUrl,
  buildLogoutUrl,
  createOpaqueValue,
  createPkcePair,
  nonceMatches,
  readTokenSet,
  refreshTokenBody,
} from '../../../shared/shopify/oauth'
import {
  clearedAuthCookies,
  decryptPayload,
  loginCookies,
  readCustomerSession,
  readLoginTransaction,
  sessionCookies,
  sessionFitsHeaderBudget,
  type CustomerSession,
  type PlannedCookie,
} from '../../../shared/shopify/session'
import type { CustomerIdentityQuery } from '../../../shared/shopify/types'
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

export async function beginCustomerLogin(env: ShopifyEnv, siteUrl: string, fetchImpl?: typeof fetch): Promise<AccountResult> {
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
    cookies: loginCookies({ state, verifier: pkce.verifier, nonce }, env.NUXT_SHOPIFY_SESSION_KEY!.trim()),
  }
}

export async function completeCustomerLogin(input: {
  env: ShopifyEnv
  siteUrl: string
  query: Record<string, string | undefined>
  stateCookie?: string
  pkceCookie?: string
  fetchImpl?: typeof fetch
}): Promise<AccountResult> {
  const readiness = shopifyReadiness(input.env)
  if (!readiness.storeDomain || !readiness.customer) {
    return notConfigured(readiness.missing)
  }
  const key = input.env.NUXT_SHOPIFY_SESSION_KEY!.trim()
  const transaction = readLoginTransaction(input.stateCookie, input.pkceCookie, key)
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
  if (!tokens?.idToken || !nonceMatches(tokens.idToken, transaction.nonce)) {
    return { status: 400, body: { status: 'rejected', reason: 'nonce' }, cookies: clearedAuthCookies() }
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
  const cookies = sessionCookies(session, key)
  const budget = sessionFitsHeaderBudget(cookies)
  if (!budget.fits) {
    return {
      status: 500,
      body: { status: 'rejected', reason: 'header-budget', bytes: budget.bytes, limit: budget.limit },
      cookies: clearedAuthCookies(),
    }
  }
  return {
    status: 302,
    body: { status: 'signed-in', headerBytes: budget.bytes, headerLimit: budget.limit },
    redirect: `${origin}/`,
    cookies,
  }
}

export async function refreshCustomerSession(input: {
  env: ShopifyEnv
  siteUrl: string
  cookies: { session?: string, refresh?: string, idToken?: string, customer?: string }
  fetchImpl?: typeof fetch
}): Promise<AccountResult> {
  const readiness = shopifyReadiness(input.env)
  if (!readiness.storeDomain || !readiness.customer) {
    return notConfigured(readiness.missing)
  }
  const key = input.env.NUXT_SHOPIFY_SESSION_KEY!.trim()
  const current = readCustomerSession(input.cookies, key)
  if (!current) {
    return { status: 401, body: { status: 'signed-out' }, cookies: [] }
  }
  let session = current
  if (session.expiresAt <= Date.now()) {
    if (!session.refreshToken) {
      return { status: 401, body: { status: 'reauthenticate' }, cookies: clearedAuthCookies() }
    }
    const openId = await discoverOpenId(readiness.storeDomain, input.fetchImpl)
    const tokenBody = await postTokenRequest({
      url: openId.tokenEndpoint,
      body: refreshTokenBody(input.env.NUXT_SHOPIFY_CUSTOMER_CLIENT_ID!.trim(), session.refreshToken),
      origin: siteOrigin(input.siteUrl),
      secrets: [session.refreshToken, session.accessToken],
      fetchImpl: input.fetchImpl,
    })
    const tokens = readTokenSet(tokenBody)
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
  if (!isPinnedCustomerGraphqlUrl(session.graphqlUrl, readiness.storeDomain)) {
    throw new ShopifyRequestError('Shopify Customer Account API is not on the pinned version', {
      status: 0,
      requestId: null,
      codes: ['VERSION'],
    })
  }
  const identified = await customerRequest<CustomerIdentityQuery>({
    storeDomain: readiness.storeDomain,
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
      headerBytes: budget.bytes,
      headerLimit: budget.limit,
      withinHeaderBudget: budget.fits,
    },
    cookies,
  }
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
