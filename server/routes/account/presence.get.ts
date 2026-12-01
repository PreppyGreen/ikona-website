import { PRIVATE_CACHE_CONTROL } from '../../../shared/cache/policy'
import { retailAudienceFor } from '../../utils/retail-request'

/** A 200 status for both guests and signed-in customers, so the header check is not a browser error. */
export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', PRIVATE_CACHE_CONTROL)
  setHeader(event, 'x-robots-tag', 'noindex, nofollow')
  const audience = await retailAudienceFor(event)
  return { signedIn: audience.signedIn }
})