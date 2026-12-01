import { readCustomerOrders } from '../../services/shopify/account-data'
import { applyAccountResult } from '../../utils/account-response'
import { accountRequest } from '../../utils/account-request'

export default defineEventHandler(async (event) => {
  const cursor = getQuery(event).cursor
  return applyAccountResult(event, await readCustomerOrders(accountRequest(event), Array.isArray(cursor) ? cursor[0] : cursor))
})
