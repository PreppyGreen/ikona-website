import { readAuthenticatedProfessionalPrices } from '../../services/shopify/professional-prices'
import { applyAccountResult, shopifyEnv } from '../../utils/account-response'

export default defineEventHandler(async (event) => {
  const context = event.context as { ikonaTradePricing?: boolean }
  context.ikonaTradePricing = true
  const config = useRuntimeConfig()
  const result = await readAuthenticatedProfessionalPrices({
    env: shopifyEnv(),
    siteUrl: String(config.public.siteUrl),
    cookies: {
      session: getCookie(event, 'ikona_session'),
      refresh: getCookie(event, 'ikona_refresh'),
      idToken: getCookie(event, 'ikona_id_token'),
      customer: getCookie(event, 'ikona_customer'),
    },
  })
  return applyAccountResult(event, result)
})
