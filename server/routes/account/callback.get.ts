import { completeCustomerLogin } from '../../services/shopify/customer-account'
import { applyAccountResult, shopifyEnv } from '../../utils/account-response'

function singleQuery(event: Parameters<typeof getQuery>[0]): Record<string, string | undefined> {
  const output: Record<string, string | undefined> = {}
  for (const [key, value] of Object.entries(getQuery(event))) {
    if (typeof value === 'string') {
      output[key] = value
    }
    else if (Array.isArray(value) && typeof value[0] === 'string') {
      output[key] = value[0]
    }
  }
  return output
}

export default defineEventHandler(async (event) => {
  const result = await completeCustomerLogin({
    env: shopifyEnv(),
    siteUrl: String(useRuntimeConfig().public.siteUrl),
    query: singleQuery(event),
    stateCookie: getCookie(event, 'ikona_oauth_state'),
    pkceCookie: getCookie(event, 'ikona_pkce'),
  })
  return applyAccountResult(event, result)
})
