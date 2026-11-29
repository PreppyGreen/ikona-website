import { refreshCustomerSession } from '../../services/shopify/customer-account'
import { applyAccountResult, shopifyEnv } from '../../utils/account-response'

export default defineEventHandler(async (event) => {
  const result = await refreshCustomerSession({
    env: shopifyEnv(),
    siteUrl: String(useRuntimeConfig().public.siteUrl),
    cookies: {
      session: getCookie(event, 'ikona_session'),
      refresh: getCookie(event, 'ikona_refresh'),
      idToken: getCookie(event, 'ikona_id_token'),
      customer: getCookie(event, 'ikona_customer'),
    },
  })
  const incoming = Buffer.byteLength(`cookie: ${getHeader(event, 'cookie') ?? ''}`, 'utf8')
  if (result.body.status === 'signed-in') {
    result.body.incomingCookieBytes = incoming
  }
  return applyAccountResult(event, result)
})