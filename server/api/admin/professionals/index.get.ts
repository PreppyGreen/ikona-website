import { PRIVATE_CACHE_CONTROL } from '../../../../shared/cache/policy'
import {
  buildQueue,
  fixtureQueueRecords,
  parseDeskFilter,
  parseDeskPage,
  parseDeskSearch,
} from '../../../../shared/shopify/professional-desk'
import { authoriseProfessionalDesk } from '../../../services/shopify/professional-desk-auth'
import { readProfessionalDeskQueue } from '../../../services/shopify/professional-desk'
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
      refreshedAt: new Date().toISOString(),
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
  const queue = await readProfessionalDeskQueue({
    auth,
    env: shopifyEnv(),
    filter,
    search,
    after: typeof query.after === 'string' && query.after.length > 0 && query.after.length < 500 ? query.after : null,
  })
  if (!queue.ok) {
    return finish(event, queue.status, { status: 'error', message: queue.reason })
  }
  return finish(event, 200, { ...queue.queue, authentication: auth.mode, reviewer: auth.reviewer })
})
