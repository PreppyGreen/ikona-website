import { customerIdFromNumber } from '../../../../../shared/shopify/professional-desk'
import { PRIVATE_CACHE_CONTROL } from '../../../../../shared/cache/policy'
import { authoriseProfessionalDesk } from '../../../../services/shopify/professional-desk-auth'
import { executeProfessionalDecision } from '../../../../services/shopify/professional-decision'
import { adminRequest } from '../../../../../shared/shopify/clients'
import { shopifyEnv } from '../../../../utils/account-response'
import type { ReviewAction } from '../../../../../shared/shopify/professional-review'

const ACTIONS = ['approve', 'decline', 'suspend', 'reinstate', 'reopen'] as const

function finish(event: Parameters<typeof setHeader>[0], status: number, body: unknown) {
  setResponseStatus(event, status)
  setHeader(event, 'cache-control', PRIVATE_CACHE_CONTROL)
  setHeader(event, 'x-robots-tag', 'noindex, nofollow, noarchive')
  if (status === 401) {
    setHeader(event, 'x-shopify-retry-invalid-session-request', '1')
  }
  return body
}

export default defineEventHandler(async (event) => {
  const customerNumber = getRouterParam(event, 'customerId') ?? ''
  const customerId = customerIdFromNumber(customerNumber)
  if (!customerId) {
    return finish(event, 404, { status: 'error', message: 'That customer number is not valid.' })
  }
  const config = useRuntimeConfig(event)
  const auth = await authoriseProfessionalDesk({
    authorization: getHeader(event, 'authorization') ?? null,
    env: shopifyEnv(),
    environment: String(config.public.environment),
    preview: false,
    now: Math.floor(Date.now() / 1000),
  })
  if (!auth.ok) {
    return finish(event, auth.status, { status: 'error', message: auth.reason })
  }
  if (auth.mode !== 'staff' || !auth.reviewer || !auth.accessToken) {
    return finish(event, 403, { status: 'error', message: 'A Shopify staff session is required for a decision.' })
  }
  const body = await readBody(event)
  const record = body && typeof body === 'object' ? body as Record<string, unknown> : {}
  const action = ACTIONS.find(item => item === record.action)
  if (!action) {
    return finish(event, 422, { status: 'error', message: 'Choose a decision.' })
  }
  const request = async <T>(query: string, variables?: Record<string, unknown>) => {
    const result = await adminRequest<T>({
      storeDomain: auth.storeDomain,
      token: auth.accessToken!,
      query,
      variables,
    })
    return result.data
  }
  try {
    const outcome = await executeProfessionalDecision({
      request,
      customerId,
      action: action as ReviewAction,
      reviewerId: auth.reviewer.id,
      reviewerName: auth.reviewer.name,
      address: record.address,
      customerReason: record.customerReason,
      internalNotes: record.internalNotes,
    })
    return finish(event, outcome.status, outcome.body)
  }
  catch {
    return finish(event, 503, { status: 'error', message: 'The decision could not be completed. If a claim is open, resume it rather than starting another.' })
  }
})
