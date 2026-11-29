import { beginCustomerLogin } from '../../services/shopify/customer-account'
import { applyAccountResult, shopifyEnv } from '../../utils/account-response'

export default defineEventHandler(async (event) => {
  const result = await beginCustomerLogin(shopifyEnv(), String(useRuntimeConfig().public.siteUrl))
  return applyAccountResult(event, result)
})
