import { accountDevUiEnabled } from '../../../shared/shopify/oauth'
import { beginCustomerLogin } from '../../services/shopify/customer-account'
import { applyAccountResult, shopifyEnv } from '../../utils/account-response'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const devUi = accountDevUiEnabled(String(config.public.environment), config.public.accountDevUi)
  const requested = getQuery(event).return
  const result = await beginCustomerLogin(shopifyEnv(), String(config.public.siteUrl), typeof requested === 'string' ? requested : undefined, devUi)
  return applyAccountResult(event, result)
})
