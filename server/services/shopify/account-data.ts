import {
  addressGid,
  addressVariables,
  jsonHasSecret,
  mutationFields,
  orderGid,
  readAccount,
  readAddressInput,
  readAddressPage,
  readCursor,
  readOrder,
  readOrderPage,
  readPhone,
  readProfileUpdate,
  resourceNumber,
  type AddressInput,
} from '../../../shared/shopify/account-view'
import { customerRequest } from '../../../shared/shopify/clients'
import { shopifyReadiness, type ShopifyEnv } from '../../../shared/shopify/config'
import {
  CUSTOMER_ACCOUNT,
  CUSTOMER_ADDRESS_CREATE,
  CUSTOMER_ADDRESS_DELETE,
  CUSTOMER_ADDRESS_UPDATE,
  CUSTOMER_ADDRESSES,
  CUSTOMER_ORDER,
  CUSTOMER_ORDERS,
  CUSTOMER_UPDATE,
} from '../../../shared/shopify/documents'
import { ShopifyRequestError } from '../../../shared/shopify/errors'
import { clearedAuthCookies, type CustomerSession, type PlannedCookie } from '../../../shared/shopify/session'
import { openCustomerSession, type AccountResult } from './customer-account'

export interface AccountRequest {
  env: ShopifyEnv
  siteUrl: string
  cookies: { session?: string, refresh?: string, idToken?: string, customer?: string }
  fetchImpl?: typeof fetch
}

function unavailable(cookies: PlannedCookie[]): AccountResult {
  return { status: 502, body: { status: 'unavailable' }, cookies }
}

function invalid(cookies: PlannedCookie[], fields: Record<string, string>): AccountResult {
  return { status: 422, body: { status: 'invalid', fields }, cookies }
}

function rejected(cookies: PlannedCookie[], errors: unknown): AccountResult {
  const fields = mutationFields(errors)
  return {
    status: 422,
    body: { status: 'rejected', message: Object.values(fields)[0] ?? 'This change could not be saved. Try again.', fields },
    cookies,
  }
}

function missing(cookies: PlannedCookie[]): AccountResult {
  return { status: 404, body: { status: 'not-found' }, cookies }
}

function publish(cookies: PlannedCookie[], body: Record<string, unknown>): AccountResult {
  if (jsonHasSecret(body)) {
    return unavailable(cookies)
  }
  return { status: 200, body, cookies }
}

async function sessionFor(input: AccountRequest): Promise<{ session: CustomerSession, cookies: PlannedCookie[] } | AccountResult> {
  const opened = await openCustomerSession(input)
  if (!opened.session) {
    return opened.result
  }
  return { session: opened.session, cookies: opened.result.cookies }
}

function failed(value: { session: CustomerSession, cookies: PlannedCookie[] } | AccountResult): value is AccountResult {
  return 'status' in value
}

async function query<T>(input: AccountRequest, session: CustomerSession, document: string, variables?: Record<string, unknown>): Promise<T> {
  const readiness = shopifyReadiness(input.env)
  if (!readiness.storeDomain) {
    throw new ShopifyRequestError('Shopify development store is not configured', { status: 0, requestId: null, codes: ['CONFIG'] })
  }
  const response = await customerRequest<T>({
    storeDomain: readiness.storeDomain,
    graphqlUrl: session.graphqlUrl,
    accessToken: session.accessToken,
    query: document,
    variables,
    origin: input.siteUrl.replace(/\/$/, ''),
    fetchImpl: input.fetchImpl,
  })
  return response.data
}

async function withSession(input: AccountRequest, run: (session: CustomerSession, cookies: PlannedCookie[]) => Promise<AccountResult>): Promise<AccountResult> {
  const opened = await sessionFor(input)
  if (failed(opened)) {
    return opened
  }
  try {
    return await run(opened.session, opened.cookies)
  }
  catch (error) {
    if (error instanceof ShopifyRequestError) {
      return unavailable(opened.cookies)
    }
    throw error
  }
}

function userErrors(data: unknown, key: string): unknown[] {
  const payload = data && typeof data === 'object' ? (data as Record<string, unknown>)[key] : null
  const errors = payload && typeof payload === 'object' ? (payload as { userErrors?: unknown }).userErrors : null
  return Array.isArray(errors) ? errors : []
}

export function readCustomerAccount(input: AccountRequest): Promise<AccountResult> {
  return withSession(input, async (session, cookies) => {
    const account = readAccount(await query(input, session, CUSTOMER_ACCOUNT))
    if (!account) {
      return { status: 401, body: { status: 'signed-out' }, cookies: clearedAuthCookies() }
    }
    return publish(cookies, { status: 'ok', account })
  })
}

export function updateCustomerAccount(input: AccountRequest, body: unknown): Promise<AccountResult> {
  return withSession(input, async (session, cookies) => {
    const profile = readProfileUpdate(body)
    if ('ok' in profile) {
      return invalid(cookies, profile.fields)
    }
    const updated = await query<{ customerUpdate?: { customer?: { firstName?: string | null, lastName?: string | null } | null } }>(input, session, CUSTOMER_UPDATE, { input: { firstName: profile.firstName, lastName: profile.lastName } })
    const errors = userErrors(updated, 'customerUpdate')
    if (errors.length > 0) {
      return rejected(cookies, errors)
    }
    const savedName = updated.customerUpdate?.customer
    const firstName = savedName?.firstName ?? ''
    const lastName = savedName?.lastName ?? ''
    if (!savedName || firstName !== profile.firstName || lastName !== profile.lastName) {
      return unavailable(cookies)
    }
    const account = readAccount(await query(input, session, CUSTOMER_ACCOUNT))
    if (!account) {
      return unavailable(cookies)
    }
    const name = [firstName, lastName].filter(Boolean).join(' ')
    return publish(cookies, {
      status: 'saved',
      account: {
        ...account,
        firstName,
        lastName,
        heading: name || account.email || 'My account',
      },
    })
  })
}

export function readCustomerOrders(input: AccountRequest, after: unknown): Promise<AccountResult> {
  return withSession(input, async (session, cookies) => {
    if (after !== undefined && after !== null && after !== '' && readCursor(after) === null) {
      return invalid(cookies, { cursor: 'That page is not available.' })
    }
    const page = readOrderPage(await query(input, session, CUSTOMER_ORDERS, { after: readCursor(after) }))
    if (!page) {
      return unavailable(cookies)
    }
    return publish(cookies, { status: 'ok', ...page })
  })
}

export function readCustomerOrder(input: AccountRequest, id: string): Promise<AccountResult> {
  return withSession(input, async (session, cookies) => {
    const gid = orderGid(id)
    if (!gid) {
      return missing(cookies)
    }
    const order = readOrder(await query(input, session, CUSTOMER_ORDER, { id: gid }), id)
    if (!order) {
      return missing(cookies)
    }
    return publish(cookies, { status: 'ok', order })
  })
}

async function addresses(input: AccountRequest, session: CustomerSession) {
  return readAddressPage(await query(input, session, CUSTOMER_ADDRESSES))
}

export function readCustomerAddresses(input: AccountRequest): Promise<AccountResult> {
  return withSession(input, async (session, cookies) => {
    const page = await addresses(input, session)
    if (!page) {
      return unavailable(cookies)
    }
    return publish(cookies, { status: 'ok', ...page })
  })
}

async function savedAddresses(input: AccountRequest, session: CustomerSession, cookies: PlannedCookie[], confirm: (page: NonNullable<Awaited<ReturnType<typeof addresses>>>) => boolean) {
  let page = await addresses(input, session)
  if (!page || !confirm(page)) {
    await new Promise(resolve => setTimeout(resolve, 400))
    page = await addresses(input, session)
  }
  if (!page || !confirm(page)) {
    return unavailable(cookies)
  }
  return publish(cookies, { status: 'saved', ...page })
}

export function createCustomerAddress(input: AccountRequest, body: unknown): Promise<AccountResult> {
  return withSession(input, async (session, cookies) => {
    const address = readAddressInput(body)
    if ('ok' in address) {
      return invalid(cookies, address.fields)
    }
    const created = await query<{ customerAddressCreate?: { customerAddress?: { id?: string | null } | null } }>(input, session, CUSTOMER_ADDRESS_CREATE, addressVariables(address))
    const errors = userErrors(created, 'customerAddressCreate')
    if (errors.length > 0) {
      const createdId = resourceNumber(created.customerAddressCreate?.customerAddress?.id, 'CustomerAddress')
      if (createdId) {
        try {
          await query(input, session, CUSTOMER_ADDRESS_DELETE, { addressId: `gid://shopify/CustomerAddress/${createdId}` })
        }
        catch {
          // The telephone was rejected. Keep that field error even if the new address cannot be removed.
        }
      }
      return rejected(cookies, errors)
    }
    const id = resourceNumber(created.customerAddressCreate?.customerAddress?.id, 'CustomerAddress')
    if (!id) {
      return unavailable(cookies)
    }
    if (address.defaultAddress) {
      const page = await addresses(input, session)
      const gid = page ? addressGid(id, page.addresses) : null
      if (gid && page?.addresses.some(item => item.id === id && !item.default)) {
        const updated = await query(input, session, CUSTOMER_ADDRESS_UPDATE, { addressId: gid, defaultAddress: true })
        const updateErrors = userErrors(updated, 'customerAddressUpdate')
        if (updateErrors.length > 0) {
          return rejected(cookies, updateErrors)
        }
      }
    }
    return savedAddresses(input, session, cookies, page => page.addresses.some(item => item.id === id && (!address.defaultAddress || item.default)))
  })
}

export function updateCustomerAddress(input: AccountRequest, id: string, body: unknown): Promise<AccountResult> {
  return withSession(input, async (session, cookies) => {
    const current = await addresses(input, session)
    if (!current) {
      return unavailable(cookies)
    }
    const gid = addressGid(id, current.addresses)
    if (!gid) {
      return missing(cookies)
    }
    const action = body && typeof body === 'object' ? (body as { action?: unknown }).action : null
    if (action === 'delete') {
      const deleted = await query<{ customerAddressDelete?: { deletedAddressId?: string | null } }>(input, session, CUSTOMER_ADDRESS_DELETE, { addressId: gid })
      const errors = userErrors(deleted, 'customerAddressDelete')
      if (errors.length > 0) {
        return rejected(cookies, errors)
      }
      if (resourceNumber(deleted.customerAddressDelete?.deletedAddressId, 'CustomerAddress') !== id) {
        return unavailable(cookies)
      }
      return savedAddresses(input, session, cookies, page => page.addresses.every(item => item.id !== id))
    }
    if (action === 'default') {
      const updated = await query(input, session, CUSTOMER_ADDRESS_UPDATE, { addressId: gid, defaultAddress: true })
      const errors = userErrors(updated, 'customerAddressUpdate')
      if (errors.length > 0) {
        return rejected(cookies, errors)
      }
      return savedAddresses(input, session, cookies, page => page.addresses.some(item => item.id === id && item.default))
    }
    const address: AddressInput | { ok: false, fields: Record<string, string> } = readAddressInput(body)
    if ('ok' in address) {
      return invalid(cookies, address.fields)
    }
    const updated = await query(input, session, CUSTOMER_ADDRESS_UPDATE, { addressId: gid, ...addressVariables(address) })
    const errors = userErrors(updated, 'customerAddressUpdate')
    if (errors.length > 0) {
      return rejected(cookies, errors)
    }
    const previous = current.addresses.find(item => item.id === id)
    let page = await addresses(input, session)
    const samePhone = (saved: string | null) => (saved ? readPhone(saved) ?? saved : null) === address.phoneNumber
    const matches = (candidate: NonNullable<Awaited<ReturnType<typeof addresses>>>) => candidate.addresses.some(item => item.id === id && item.address1 === address.address1 && item.zip === address.zip && item.default === address.defaultAddress && samePhone(item.phone))
    if (!page || !matches(page)) {
      await new Promise(resolve => setTimeout(resolve, 400))
      page = await addresses(input, session)
    }
    const saved = page?.addresses.find(item => item.id === id)
    if (!page || !saved || saved.address1 !== address.address1 || saved.zip !== address.zip || saved.default !== address.defaultAddress) {
      return unavailable(cookies)
    }
    if (!samePhone(saved.phone)) {
      if (previous && previous.phone !== saved.phone) {
        try {
          await query(input, session, CUSTOMER_ADDRESS_UPDATE, {
            addressId: gid,
            address: { phoneNumber: previous.phone },
          })
        }
        catch {
          // The entered telephone was not stored. Keep the field error.
        }
      }
      return invalid(cookies, { phone: 'Enter a valid UK telephone number.' })
    }
    return publish(cookies, { status: 'saved', ...page })
  })
}
