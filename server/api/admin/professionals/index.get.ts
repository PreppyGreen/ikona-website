import { PRIVATE_CACHE_CONTROL } from '../../../../shared/cache/policy'
import {
  buildQueue,
  fixtureQueueRecords,
  parseDeskFilter,
  parseDeskPage,
  parseDeskSearch,
  unprovisionedQueue,
} from '../../../../shared/shopify/professional-desk'
import { authoriseProfessionalDesk } from '../../../services/shopify/professional-desk-auth'
import { shopifyEnv } from '../../../utils/account-response'

function finish(event: Parameters<typeof setHeader>[0], status: number, body: unknown) {
  setResponseStatus(event, status)
  setHeader(event, 'cache-control', PRIVATE_CACHE_CONTROL)
  setHeader(event, 'x-robots-tag', 'noindex, nofollow')
  if (status === 401) {
    setHeader(event, 'x-shopify-retry-invalid-session-request', '1')
  }
  return body
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const query = getQuery(event)
  const filter = parseDeskFilter(query.status)
  const search = parseDeskSearch(query.q)
  const page = parseDeskPage(query.page)
  const fixture = typeof query.fixture === 'string' ? query.fixture : ''
  if (config.public.environment === 'local' && (fixture === 'pending' || fixture === 'empty' || fixture === 'pagination' || fixture === 'error')) {
    if (fixture === 'error') {
      return finish(event, 503, { status: 'error', message: 'The application queue could not be read. Fixture.' })
    }
    const records = fixture === 'empty' ? [] : fixture === 'pending' ? fixtureQueueRecords().slice(0, 1) : fixtureQueueRecords()
    return finish(event, 200, buildQueue({
      source: 'fixture',
      label: 'Fixture. These are not live Shopify applications.',
      records,
      filter,
      search,
      page,
    }))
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
  return finish(event, 200, {
    ...unprovisionedQueue(filter, search),
    authentication: auth.mode,
    reviewer: auth.reviewer,
    message: 'Shopify customer search does not filter this application metafield. The review-record index has not been created, so this queue does not scan customers.',
  })
})
