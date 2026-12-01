import { updateCustomerAccount } from '../../services/shopify/account-data'
import { applyAccountResult } from '../../utils/account-response'
import { accountRequest } from '../../utils/account-request'

export default defineEventHandler(async (event) => {
  return applyAccountResult(event, await updateCustomerAccount(accountRequest(event), await readBody(event)))
})
