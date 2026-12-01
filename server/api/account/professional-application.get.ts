import { readProfessionalApplication } from '../../services/shopify/professional-application'
import { accountRequest } from '../../utils/account-request'
import { applyAccountResult } from '../../utils/account-response'

export default defineEventHandler(async (event) => {
  return applyAccountResult(event, await readProfessionalApplication(accountRequest(event)))
})
