import { classifyCache } from '../../shared/cache/policy'
import { indexingAllowed, ROBOTS_DENIED } from '../../shared/seo/indexing'

interface PolicyContext {
  ikonaPreview?: boolean
  ikonaTradePricing?: boolean
  correlationId?: string
}

function headerValue(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) {
    return value.join('; ')
  }
  return value ?? null
}

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('request', (event) => {
    const incoming = getHeader(event, 'x-request-id')
    const correlationId = incoming && incoming.length <= 80 ? incoming : crypto.randomUUID()
    const context = event.context as PolicyContext
    context.correlationId = correlationId
    setHeader(event, 'x-request-id', correlationId)
  })

  nitroApp.hooks.hook('beforeResponse', (event) => {
    const context = event.context as PolicyContext
    const setCookie = getResponseHeader(event, 'set-cookie')
    const hasSetCookie = Array.isArray(setCookie) ? setCookie.length > 0 : Boolean(setCookie)
    const decision = classifyCache({
      path: event.path,
      cookieHeader: getHeader(event, 'cookie'),
      preview: context.ikonaPreview === true,
      tradePricing: context.ikonaTradePricing === true,
      setCookie: hasSetCookie,
      contentSecurityPolicy: headerValue(getResponseHeader(event, 'content-security-policy')),
    })

    setHeader(event, 'cache-control', decision.cacheControl)
    setHeader(event, 'x-ikona-cache-scope', decision.scope)

    const config = useRuntimeConfig(event)
    if (!indexingAllowed({
      environment: config.public.environment,
      host: getRequestHost(event, { xForwardedHost: false }),
      forwardedHost: getHeader(event, 'x-forwarded-host'),
      siteUrl: config.public.siteUrl,
      indexLive: config.public.indexLive,
    })) {
      setHeader(event, 'x-robots-tag', ROBOTS_DENIED)
    }
  })
})
