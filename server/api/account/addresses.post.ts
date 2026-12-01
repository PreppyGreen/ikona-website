import { createCustomerAddress } from '../../services/shopify/account-data'
import { applyAccountResult } from '../../utils/account-response'
import { accountRequest } from '../../utils/account-request'

export default defineEventHandler(async (event) => {
  return applyAccountResult(event, await createCustomerAddress(accountRequest(event), await readBody(event)))
})
