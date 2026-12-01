import { submitProfessionalApplication } from '../../services/shopify/professional-application'
import { accountRequest } from '../../utils/account-request'
import { applyAccountResult } from '../../utils/account-response'

export default defineEventHandler(async (event) => {
  const body = await readBody(event).catch(() => undefined)
  return applyAccountResult(event, await submitProfessionalApplication({
    ...accountRequest(event),
    body,
    origin: getHeader(event, 'origin') ?? null,
    referer: getHeader(event, 'referer') ?? null,
    requestOrigin: getRequestURL(event).origin,
  }))
})
