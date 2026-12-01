import { accountDevUiEnabled } from '../../../shared/shopify/oauth'
import { completeCustomerLogin } from '../../services/shopify/customer-account'
import { applyAccountResult, shopifyEnv } from '../../utils/account-response'

function callbackQuery(event: Parameters<typeof getQuery>[0]): Record<string, string | string[] | undefined> {
  const output: Record<string, string | string[] | undefined> = {}
  for (const [key, value] of Object.entries(getQuery(event))) {
    if (typeof value === 'string') {
      output[key] = value
    }
    else if (Array.isArray(value)) {
      output[key] = value.every((item): item is string => typeof item === 'string') ? value : []
    }
    else if (value != null) {
      output[key] = []
    }
  }
  return output
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const result = await completeCustomerLogin({
    env: shopifyEnv(),
    siteUrl: String(config.public.siteUrl),
    query: callbackQuery(event),
    stateCookie: getCookie(event, 'ikona_oauth_state'),
    pkceCookie: getCookie(event, 'ikona_pkce'),
    devUi: accountDevUiEnabled(String(config.public.environment), config.public.accountDevUi),
  })
  return applyAccountResult(event, result)
})
