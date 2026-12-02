import { BasketStoreError, decimalAmount, type Basket, type BasketOutcome } from '../../../shared/shopify/basket'
import { basketLineKey, checkoutDestination } from '../../../shared/shopify/retail-basket'
import { GUEST_AUDIENCE, RETAIL_IDENTITY_PAUSE, retailBuyerIdentity, retailIdentityConfirmed, type RetailAudience } from '../../../shared/shopify/retail-identity'
import { isBasketLineKey } from '../../../shared/shopify/shopper-basket'
import type { ShopifyEnv } from '../../../shared/shopify/config'
import { ShopifyNotConfiguredError, ShopifyRequestError } from '../../../shared/shopify/errors'
import { clearDevelopmentBasketDelivery, createDevelopmentBasket, readDevelopmentBasket, readDevelopmentCartResidue, removeDevelopmentBasketLines, updateDevelopmentBasketBuyer, updateDevelopmentBasketLines } from './basket'
import { queueBasket } from './basket-lock'

export class BasketInputError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BasketInputError'
  }
}

export interface RetailBasketResult {
  cartId: string | null
  basket: Basket | null
  expired: boolean
  unavailableMessage: string | null
  identityConfirmed: boolean
}

type AudienceResolver = () => Promise<RetailAudience>

function pauseCheckout(basket: Basket): Basket {
  const lineProblem = basket.lines.some(line => line.availableForSale === false || line.merchandiseId === null)
  return {
    ...basket,
    checkoutUrl: '',
    unavailable: lineProblem,
    messages: [RETAIL_IDENTITY_PAUSE],
  }
}

function identitySecrets(audience: RetailAudience): string[] {
  return audience.accessToken ? [audience.accessToken] : []
}

/** A temporary read failure keeps the saved basket. An expired or missing basket can be cleared. */
export function basketResponseDisposition(result: RetailBasketResult): 'keep' | 'clear' | 'publish' {
  if (result.expired || !result.cartId) {
    return 'clear'
  }
  if (!result.basket) {
    return 'keep'
  }
  return 'publish'
}

function customerMessage(error: unknown): string {
  if (error instanceof BasketStoreError) {
    return 'The basket cannot be updated from this shop yet.'
  }
  if (error instanceof ShopifyNotConfiguredError || error instanceof ShopifyRequestError) {
    return 'The basket could not be updated. Your items are still saved.'
  }
  return 'The basket could not be updated. Your items are still saved.'
}

function readFailure(cartId: string, error: unknown): RetailBasketResult {
  if (error instanceof BasketStoreError || error instanceof ShopifyNotConfiguredError) {
    return { cartId: null, basket: null, expired: false, unavailableMessage: customerMessage(error), identityConfirmed: false }
  }
  return { cartId, basket: null, expired: false, unavailableMessage: customerMessage(error), identityConfirmed: false }
}

/**
 * The buyer-identity mutation can return the new line prices before `purchasingCompany` is present.
 * A cart with no user errors is read again. Checkout stays closed unless that read shows the location this server selected.
 */
export async function settleRetailIdentity(env: ShopifyEnv, cartId: string, outcome: BasketOutcome, audience: RetailAudience, fetchImpl?: typeof fetch, buyerIp?: string | null): Promise<{ basket: Basket | null, confirmed: boolean }> {
  if (outcome.userErrors.length > 0 || !outcome.basket) {
    return { basket: outcome.basket, confirmed: false }
  }
  if (retailIdentityConfirmed(outcome.basket, audience)) {
    return { basket: outcome.basket, confirmed: true }
  }
  try {
    const reread = await readDevelopmentBasket(env, outcome.basket.id || cartId, fetchImpl, identitySecrets(audience), buyerIp)
    if (!reread.basket || reread.userErrors.length > 0) {
      return { basket: outcome.basket, confirmed: false }
    }
    return { basket: reread.basket, confirmed: retailIdentityConfirmed(reread.basket, audience) }
  }
  catch {
    return { basket: outcome.basket, confirmed: false }
  }
}

export async function alignRetailCart(env: ShopifyEnv, cartId: string, audience: RetailAudience, fetchImpl?: typeof fetch, buyerIp?: string | null): Promise<RetailBasketResult> {
  let read: BasketOutcome
  try {
    read = await readDevelopmentBasket(env, cartId, fetchImpl, identitySecrets(audience))
  }
  catch (error) {
    return readFailure(cartId, error)
  }
  if (!read.basket) {
    return { cartId: null, basket: null, expired: true, unavailableMessage: 'Your basket has expired. Please add the items again.', identityConfirmed: false }
  }
  if (audience.preserve) {
    return { cartId, basket: pauseCheckout(read.basket), expired: false, unavailableMessage: RETAIL_IDENTITY_PAUSE, identityConfirmed: false }
  }
  try {
    const updated = await updateDevelopmentBasketBuyer(env, cartId, retailBuyerIdentity(audience.accessToken, audience.companyLocationId ?? null), fetchImpl, identitySecrets(audience), buyerIp)
    const settled = await settleRetailIdentity(env, cartId, updated, audience, fetchImpl, buyerIp)
    const basket = settled.basket ?? read.basket
    return {
      cartId,
      basket: settled.confirmed ? basket : pauseCheckout(basket),
      expired: false,
      unavailableMessage: settled.confirmed ? null : RETAIL_IDENTITY_PAUSE,
      identityConfirmed: settled.confirmed,
    }
  }
  catch {
    return {
      cartId,
      basket: pauseCheckout(read.basket),
      expired: false,
      unavailableMessage: RETAIL_IDENTITY_PAUSE,
      identityConfirmed: false,
    }
  }
}

function merchandiseLines(basket: Basket): { merchandiseId: string, quantity: number }[] | null {
  const lines: { merchandiseId: string, quantity: number }[] = []
  for (const line of basket.lines) {
    if (!line.merchandiseId || !Number.isInteger(line.quantity) || line.quantity < 1) {
      return null
    }
    lines.push({ merchandiseId: line.merchandiseId, quantity: line.quantity })
  }
  return lines
}

function sameMerchandise(source: { merchandiseId: string, quantity: number }[], basket: Basket): boolean {
  const saved = basket.lines.map(line => `${line.merchandiseId}:${line.quantity}`).sort()
  const expected = source.map(line => `${line.merchandiseId}:${line.quantity}`).sort()
  return saved.length === expected.length && saved.every((line, index) => line === expected[index])
}

/** Copy merchandise into a new anonymous cart. The previous cart is detached, but its checkout session can retain a billing address. */
export async function releaseRetailCartBody(env: ShopifyEnv, cartId: string, fetchImpl?: typeof fetch): Promise<RetailBasketResult> {
  let read: BasketOutcome
  try {
    read = await readDevelopmentBasket(env, cartId, fetchImpl)
  }
  catch (error) {
    return readFailure(cartId, error)
  }
  if (!read.basket) {
    return { cartId: null, basket: null, expired: true, unavailableMessage: 'Your basket has expired. Please add the items again.', identityConfirmed: false }
  }
  const lines = merchandiseLines(read.basket)
  await updateDevelopmentBasketBuyer(env, cartId, retailBuyerIdentity(null), fetchImpl).catch(() => undefined)
  await clearDevelopmentBasketDelivery(env, cartId, fetchImpl).catch(() => undefined)
  if (!lines) {
    return { cartId, basket: pauseCheckout(read.basket), expired: false, unavailableMessage: RETAIL_IDENTITY_PAUSE, identityConfirmed: false }
  }
  if (lines.length === 0) {
    return { cartId, basket: read.basket, expired: false, unavailableMessage: null, identityConfirmed: true }
  }
  try {
    const created = await createDevelopmentBasket(env, lines, fetchImpl, retailBuyerIdentity(null))
    const basket = created.basket
    const residue = basket ? await readDevelopmentCartResidue(env, basket.id, fetchImpl).catch(() => null) : null
    const isolated = Boolean(basket)
      && created.userErrors.length === 0
      && basket?.countryCode === 'GB'
      && basket.purchasingLocationId === null
      && sameMerchandise(lines, basket)
      && residue !== null
      && !residue.email
      && !residue.phone
      && !residue.company
      && residue.addresses === 0
    if (!isolated || !basket) {
      return { cartId, basket: pauseCheckout(read.basket), expired: false, unavailableMessage: RETAIL_IDENTITY_PAUSE, identityConfirmed: false }
    }
    return { cartId: basket.id, basket, expired: false, unavailableMessage: null, identityConfirmed: true }
  }
  catch {
    return { cartId, basket: pauseCheckout(read.basket), expired: false, unavailableMessage: RETAIL_IDENTITY_PAUSE, identityConfirmed: false }
  }
}

export function releaseRetailCart(env: ShopifyEnv, cartId: string, fetchImpl?: typeof fetch): Promise<RetailBasketResult> {
  return queueBasket(cartId, () => releaseRetailCartBody(env, cartId, fetchImpl))
}

export async function loadRetailBasket(env: ShopifyEnv, cartId: string | null, fetchImpl?: typeof fetch, resolveAudience: AudienceResolver = async () => GUEST_AUDIENCE, buyerIp?: string | null): Promise<RetailBasketResult> {
  if (!cartId) {
    return { cartId: null, basket: null, expired: false, unavailableMessage: null, identityConfirmed: true }
  }
  return queueBasket(cartId, async () => {
    const audience = await resolveAudience()
    if (audience.releaseCustomer) {
      return releaseRetailCartBody(env, cartId, fetchImpl)
    }
    return alignRetailCart(env, cartId, audience, fetchImpl, buyerIp)
  })
}

export async function changeRetailBasketLine(env: ShopifyEnv, cartId: string, lineId: string, quantity: number, fetchImpl?: typeof fetch, resolveAudience: AudienceResolver = async () => GUEST_AUDIENCE, buyerIp?: string | null): Promise<RetailBasketResult> {
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 99) {
    throw new BasketInputError('Choose a quantity from 0 to 99.')
  }
  if (!isBasketLineKey(lineId)) {
    throw new BasketInputError('That basket line could not be found.')
  }
  return queueBasket(cartId, async () => {
    const audience = await resolveAudience()
    if (audience.releaseCustomer) {
      return releaseRetailCartBody(env, cartId, fetchImpl)
    }
    try {
      const aligned = await alignRetailCart(env, cartId, audience, fetchImpl, buyerIp)
      const match = aligned.basket?.lines.find(line => basketLineKey(line.id) === lineId)
      if (!aligned.basket || !match) {
        return aligned.basket
          ? { ...aligned, unavailableMessage: aligned.unavailableMessage ?? 'That basket line could not be found.' }
          : aligned
      }
      const outcome = quantity === 0
        ? await removeDevelopmentBasketLines(env, cartId, [match.id], fetchImpl)
        : await updateDevelopmentBasketLines(env, cartId, [{ id: match.id, quantity }], fetchImpl, buyerIp)
      if (!outcome.basket) {
        return { cartId: null, basket: null, expired: true, unavailableMessage: 'Your basket has expired. Please add the items again.', identityConfirmed: false }
      }
      const saved = outcome.basket.lines.find(line => line.id === match.id)
      let unavailableMessage: string | null = null
      if (quantity > 0 && saved && saved.quantity < quantity) {
        const packs = saved.quantity === 1 ? '1 pack' : `${saved.quantity} packs`
        unavailableMessage = `Only ${packs} of this shade and length are currently available. We've updated your basket.`
      }
      if (quantity > 0 && !saved) {
        unavailableMessage = 'That item is no longer available. We\'ve updated your basket.'
      }
      const settled = await settleRetailIdentity(env, cartId, outcome, audience, fetchImpl, buyerIp)
      const confirmed = settled.confirmed
      if (!confirmed) {
        return { cartId, basket: pauseCheckout(settled.basket ?? outcome.basket), expired: false, unavailableMessage: RETAIL_IDENTITY_PAUSE, identityConfirmed: false }
      }
      return { cartId, basket: settled.basket, expired: false, unavailableMessage, identityConfirmed: true }
    }
    catch (error) {
      if (error instanceof BasketStoreError) {
        return { cartId: null, basket: null, expired: false, unavailableMessage: customerMessage(error), identityConfirmed: false }
      }
      return { cartId, basket: null, expired: false, unavailableMessage: customerMessage(error), identityConfirmed: false }
    }
  })
}

/** An empty `buyerIdentity.email` is normal for a token-backed cart and is not an authentication failure. */
function checkoutHandoverReady(basket: Basket): boolean {
  const subtotal = decimalAmount(basket.subtotal.amount)
  if (basket.currency !== 'GBP' || basket.subtotal.currencyCode !== 'GBP' || subtotal === null) {
    return false
  }
  return basket.lines.every((line) => {
    const unit = line.unitPrice ? decimalAmount(line.unitPrice.amount) : null
    return line.merchandiseId !== null
      && line.availableForSale !== false
      && line.quantity >= 1
      && line.unitPrice?.currencyCode === 'GBP'
      && unit !== null
      && line.lineTotal.currencyCode === 'GBP'
  })
}

export async function prepareRetailCheckout(env: ShopifyEnv, cartId: string | null, fetchImpl?: typeof fetch, resolveAudience: AudienceResolver = async () => GUEST_AUDIENCE, buyerIp?: string | null): Promise<{ url: string | null, result: RetailBasketResult }> {
  if (!cartId) {
    return { url: null, result: { cartId: null, basket: null, expired: false, unavailableMessage: 'Your basket is empty.', identityConfirmed: false } }
  }
  return queueBasket(cartId, async () => {
    const audience = await resolveAudience()
    const result = audience.releaseCustomer
      ? await releaseRetailCartBody(env, cartId, fetchImpl)
      : await alignRetailCart(env, cartId, audience, fetchImpl, buyerIp)
    if (!result.identityConfirmed || !result.basket || !result.cartId) {
      return { url: null, result: { ...result, unavailableMessage: result.unavailableMessage ?? RETAIL_IDENTITY_PAUSE } }
    }
    let fresh: BasketOutcome
    try {
      fresh = await readDevelopmentBasket(env, result.cartId, fetchImpl, identitySecrets(audience), buyerIp)
    }
    catch {
      return { url: null, result: { ...result, basket: pauseCheckout(result.basket), unavailableMessage: RETAIL_IDENTITY_PAUSE, identityConfirmed: false } }
    }
    const basket = fresh.basket
    if (!basket || fresh.userErrors.length > 0 || !retailIdentityConfirmed(basket, audience)) {
      return {
        url: null,
        result: {
          cartId: result.cartId,
          basket: pauseCheckout(basket ?? result.basket),
          expired: false,
          unavailableMessage: RETAIL_IDENTITY_PAUSE,
          identityConfirmed: false,
        },
      }
    }
    if (basket.lines.length === 0) {
      return { url: null, result: { ...result, basket, unavailableMessage: 'Your basket is empty.' } }
    }
    if (basket.unavailable || !checkoutHandoverReady(basket)) {
      return { url: null, result: { ...result, basket: pauseCheckout(basket), unavailableMessage: 'Resolve the items in your basket before checkout.', identityConfirmed: false } }
    }
    const destination = checkoutDestination(basket.checkoutUrl)
    if (!destination) {
      return { url: null, result: { ...result, basket, unavailableMessage: 'Checkout could not be opened. Your basket has been kept.' } }
    }
    return { url: destination, result: { ...result, basket, identityConfirmed: true, unavailableMessage: null } }
  })
}
