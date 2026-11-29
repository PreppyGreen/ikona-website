import { endCustomerSession } from '../../services/shopify/customer-account'
import { applyAccountResult, shopifyEnv } from '../../utils/account-response'

export default defineEventHandler(async (event) => {
  const result = await endCustomerSession({
    env: shopifyEnv(),
    siteUrl: String(useRuntimeConfig().public.siteUrl),
    idTokenCookie: getCookie(event, 'ikona_id_token'),
  })
  return applyAccountResult(event, result)
})
