import { accountDevUiEnabled } from '../../../shared/shopify/oauth'
import { HTTP_API_COMBINED_LIMIT_BYTES } from '../../../shared/shopify/version'
import { readDevelopmentAccount } from '../../services/shopify/customer-account'
import { applyAccountResult, shopifyEnv } from '../../utils/account-response'

function requestHeaderBytes(event: Parameters<typeof getRequestHeaders>[0]): number {
  const method = event.method || 'GET'
  const path = event.path || '/'
  let bytes = Buffer.byteLength(`${method} ${path} HTTP/1.1\r\n`, 'utf8')
  for (const [name, value] of Object.entries(getRequestHeaders(event))) {
    bytes += Buffer.byteLength(`${name}: ${value}\r\n`, 'utf8')
  }
  return bytes + 2
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  if (!accountDevUiEnabled(String(config.public.environment), config.public.accountDevUi)) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  const result = await readDevelopmentAccount({
    env: shopifyEnv(),
    siteUrl: String(config.public.siteUrl),
    cookies: {
      session: getCookie(event, 'ikona_session'),
      refresh: getCookie(event, 'ikona_refresh'),
      idToken: getCookie(event, 'ikona_id_token'),
      customer: getCookie(event, 'ikona_customer'),
    },
  })
  if (result.body.status === 'signed-in') {
    const requestBytes = requestHeaderBytes(event)
    result.body.requestHeaderBytes = requestBytes
    result.body.requestHeaderLimit = HTTP_API_COMBINED_LIMIT_BYTES
    result.body.withinRequestHeaderLimit = requestBytes <= HTTP_API_COMBINED_LIMIT_BYTES
  }
  return applyAccountResult(event, result)
})
