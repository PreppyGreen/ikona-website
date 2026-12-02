import { accountDevUiEnabled, loginReturnPath } from '../../../shared/shopify/oauth'
import { beginCustomerLogin } from '../../services/shopify/customer-account'
import { applyAccountResult, shopifyEnv } from '../../utils/account-response'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const devUi = accountDevUiEnabled(String(config.public.environment), config.public.accountDevUi)
  const query = getQuery(event)
  const requested = loginReturnPath(typeof query.return === 'string' ? query.return : undefined, query, devUi)
  const result = await beginCustomerLogin(shopifyEnv(), String(config.public.siteUrl), requested, devUi)
  return applyAccountResult(event, result)
})
