import { isTrustedOrigin, isVerificationEnabled } from '../../shared/security/origin'
import { PRIVATE_CACHE_CONTROL } from '../../shared/cache/policy'

export default defineEventHandler((event) => {
  const config = useRuntimeConfig(event)
  const provided = getHeader(event, 'x-ikona-origin-secret')
  const allowed = isTrustedOrigin({
    verify: isVerificationEnabled(config.originVerify),
    provided,
    current: config.originSecret,
    previous: config.originSecretPrevious,
  })

  if (!allowed) {
    setHeader(event, 'cache-control', PRIVATE_CACHE_CONTROL)
    throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
  }
})
