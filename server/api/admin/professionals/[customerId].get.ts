import { PRIVATE_CACHE_CONTROL } from '../../../../shared/cache/policy'
import { fixtureDetail } from '../../../../shared/shopify/professional-desk'
import { authoriseProfessionalDesk } from '../../../services/shopify/professional-desk-auth'
import { readProfessionalDeskCustomer } from '../../../services/shopify/professional-desk'
import { shopifyEnv } from '../../../utils/account-response'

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
  const config = useRuntimeConfig(event)
  const customerId = getRouterParam(event, 'customerId') ?? ''
  const fixture = getQuery(event).fixture
  if (config.public.environment === 'local' && (fixture === 'missing-review' || fixture === 'disagreement' || fixture === 'eligible' || fixture === 'empty')) {
    return finish(event, 200, fixtureDetail(fixture))
  }
  if (config.public.environment === 'local' && fixture === 'error') {
    return finish(event, 503, { status: 'error', message: 'The application could not be read. Fixture.' })
  }
  const auth = await authoriseProfessionalDesk({
    authorization: getHeader(event, 'authorization') ?? null,
    env: shopifyEnv(),
    environment: String(config.public.environment),
    preview: config.public.professionalDeskPreview,
    now: Math.floor(Date.now() / 1000),
  })
  if (!auth.ok) {
    return finish(event, auth.status, { status: 'error', message: auth.reason })
  }
  const result = await readProfessionalDeskCustomer({ auth, env: shopifyEnv(), customerNumber: customerId })
  if (!result.ok) {
    return finish(event, result.status, { status: 'error', message: result.reason })
  }
  return finish(event, 200, { ...result.detail, reviewer: auth.reviewer })
})
