import { PRIVATE_CACHE_CONTROL } from '../../shared/cache/policy'
import { buildHealthBody } from '../../shared/health/body'
import { writeLog } from '../utils/logger'

export default defineEventHandler((event) => {
  setHeader(event, 'cache-control', PRIVATE_CACHE_CONTROL)
  const context = event.context as { correlationId?: string }
  writeLog('info', 'health', { correlationId: context.correlationId, path: event.path })
  return buildHealthBody()
})
