import { decimalAmount } from '../../../shared/shopify/basket'
import { shopifyReadiness, type ShopifyEnv } from '../../../shared/shopify/config'
import { PROFESSIONAL_BUYER_PRICES, PROFESSIONAL_RETAIL_PRICES } from '../../../shared/shopify/documents'
import {
  buyerIdentityFor,
  mapProfessionalPrices,
  parseProfessionalCatalogue,
  professionalBasketRequest,
  professionalCartObservation,
  professionalCheckout,
  professionalIdentityApplied,
} from '../../../shared/shopify/professional'
import { toPublicBasket, type BasketOutcome } from '../../../shared/shopify/basket'
import { addDevelopmentBasketLines, createDevelopmentBasket, readDevelopmentBasket } from './basket'
import {
  openCustomerSession,
  publicProfessionalStatus,
  readProfessionalEligibility,
  type AccountResult,
} from './customer-account'
import { queryStorefront } from './storefront'

/** Shopify contextual variant amounts for one approved company location. Null leaves the retail catalogue unchanged. */
export async function professionalVariantAmounts(input: {
  env: ShopifyEnv
  accessToken: string
  companyLocationId: string
  fetchImpl?: typeof fetch
}): Promise<Map<string, string> | null> {
  const result = await queryStorefront<unknown>(input.env, PROFESSIONAL_BUYER_PRICES, {
    customerAccessToken: input.accessToken,
    companyLocationId: input.companyLocationId,
  }, input.fetchImpl, [input.accessToken])
  const prices = parseProfessionalCatalogue(result.data)
  if (!prices) {
    return null
  }
  const amounts = new Map<string, string>()
  for (const price of prices) {
    if (price.price.currencyCode !== 'GBP') {
      continue
    }
    const amount = decimalAmount(price.price.amount)
    if (amount) {
      amounts.set(price.id, amount)
    }
  }
  return amounts.size > 0 ? amounts : null
}

export async function readAuthenticatedProfessionalPrices(input: {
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
  if (!readiness.storeDomain || !readiness.storefront) {
    return { status: 503, body: { status: 'not-configured', missing: readiness.missing }, cookies: opened.result.cookies }
  }
  const eligibility = await readProfessionalEligibility({ ...input, session: opened.session })
  const retailResult = await queryStorefront<unknown>(input.env, PROFESSIONAL_RETAIL_PRICES, undefined, input.fetchImpl)
  const retail = parseProfessionalCatalogue(retailResult.data)
  if (!retail) {
    return { status: 502, body: { status: 'incomplete' }, cookies: opened.result.cookies }
  }
  let contextual: { locationId: string, prices: typeof retail } | null = null
  if (eligibility.eligible) {
    const buyerResult = await queryStorefront<unknown>(input.env, PROFESSIONAL_BUYER_PRICES, {
      customerAccessToken: opened.session.accessToken,
      companyLocationId: eligibility.locationId,
    }, input.fetchImpl)
    const prices = parseProfessionalCatalogue(buyerResult.data)
    if (!prices) {
      return { status: 502, body: { status: 'incomplete' }, cookies: opened.result.cookies }
    }
    contextual = { locationId: eligibility.locationId, prices }
  }
  const prices = mapProfessionalPrices({ eligibility, retail, contextual })
  if (!prices) {
    return { status: 502, body: { status: 'incomplete' }, cookies: opened.result.cookies }
  }
  return {
    status: 200,
    body: {
      status: 'ok',
      professional: publicProfessionalStatus(eligibility),
      prices: prices.map(price => ({
        sku: price.sku,
        retail: price.retail,
        professional: price.professional,
      })),
    },
    cookies: opened.result.cookies,
  }
}

export async function createAuthenticatedProfessionalBasket(input: {
  env: ShopifyEnv
  siteUrl: string
  cookies: { session?: string, refresh?: string, idToken?: string, customer?: string }
  lines: unknown
  fetchImpl?: typeof fetch
  retainCartId?: { id: string }
}): Promise<AccountResult> {
  const requested = professionalBasketRequest(input.lines)
  if (!requested) {
    return { status: 400, body: { status: 'rejected', reason: 'lines' }, cookies: [] }
  }
  const opened = await openCustomerSession(input)
  if (!opened.session) {
    return opened.result
  }
  const eligibility = await readProfessionalEligibility({ ...input, session: opened.session })
  if (!eligibility.eligible) {
    return {
      status: 403,
      body: { status: 'retail', professional: publicProfessionalStatus(eligibility) },
      cookies: opened.result.cookies,
    }
  }
  const retailResult = await queryStorefront<unknown>(input.env, PROFESSIONAL_RETAIL_PRICES, undefined, input.fetchImpl)
  const retail = parseProfessionalCatalogue(retailResult.data)
  const variants = new Map((retail ?? []).map(variant => [variant.sku, variant]))
  const lines = requested.flatMap((line) => {
    const variant = variants.get(line.sku)
    return variant ? [{ merchandiseId: variant.id, quantity: line.quantity }] : []
  })
  if (!retail || lines.length !== requested.length) {
    return { status: 502, body: { status: 'incomplete' }, cookies: opened.result.cookies }
  }
  const identity = buyerIdentityFor(eligibility, opened.session.accessToken)
  const secrets = identity.customerAccessToken ? [identity.customerAccessToken] : []
  const buyerResult = await queryStorefront<unknown>(input.env, PROFESSIONAL_BUYER_PRICES, {
    customerAccessToken: identity.customerAccessToken,
    companyLocationId: identity.companyLocationId,
  }, input.fetchImpl, secrets)
  const contextual = parseProfessionalCatalogue(buyerResult.data)
  const priced = contextual
    ? mapProfessionalPrices({ eligibility, retail, contextual: { locationId: eligibility.locationId, prices: contextual } })
    : null
  const expected = priced
    ? requested.flatMap((line) => {
      const match = priced.find(price => price.sku === line.sku && price.professional?.currencyCode === 'GBP')
      return match?.professional ? [{ sku: line.sku, quantity: line.quantity, amount: match.professional.amount }] : []
    })
    : []
  if (!priced || expected.length !== requested.length) {
    return { status: 502, body: { status: 'incomplete' }, cookies: opened.result.cookies }
  }
  const created = await createDevelopmentBasket(input.env, [], input.fetchImpl, identity, secrets)
  if (!created.basket || created.userErrors.length > 0) {
    return notApplied(created, eligibility.locationId, secrets, opened.result.cookies)
  }
  const identified = await readDevelopmentBasket(input.env, created.basket.id, input.fetchImpl, secrets)
  if (!professionalIdentityApplied({ basket: identified.basket, userErrors: identified.userErrors, approvedLocationId: eligibility.locationId })) {
    return notApplied(identified, eligibility.locationId, secrets, opened.result.cookies)
  }
  const added = await addDevelopmentBasketLines(input.env, created.basket.id, lines, input.fetchImpl, secrets)
  if (!added.basket || added.userErrors.length > 0) {
    return notApplied(added, eligibility.locationId, secrets, opened.result.cookies)
  }
  const reread = await readDevelopmentBasket(input.env, created.basket.id, input.fetchImpl, secrets)
  const checkoutUrl = professionalCheckout({
    basket: reread.basket,
    userErrors: reread.userErrors,
    approvedLocationId: eligibility.locationId,
    expected,
  })
  if (!checkoutUrl || !reread.basket) {
    return notApplied(reread, eligibility.locationId, secrets, opened.result.cookies)
  }
  if (input.retainCartId) {
    input.retainCartId.id = reread.basket.id
  }
  return {
    status: 200,
    body: {
      status: 'ok',
      professional: publicProfessionalStatus(eligibility),
      basket: toPublicBasket(reread.basket),
      checkoutUrl,
    },
    cookies: opened.result.cookies,
  }
}

function notApplied(outcome: BasketOutcome, approvedLocationId: string, secrets: readonly string[], cookies: AccountResult['cookies']): AccountResult {
  return {
    status: 409,
    body: {
      status: 'not-applied',
      detail: 'Shopify did not apply the professional purchasing context. The basket was not returned.',
      shopify: professionalCartObservation({ ...outcome, approvedLocationId, secrets }),
    },
    cookies,
  }
}
