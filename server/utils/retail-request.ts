import { GUEST_AUDIENCE, type RetailAudience } from '../../shared/shopify/retail-identity'
import { resolveRetailAudience } from '../services/shopify/retail-audience'
import { retailSessionRetired, retireRetailSession } from '../services/shopify/retail-session'
import { applyPlannedCookies, shopifyEnv } from './account-response'

export async function retailAudienceFor(event: Parameters<typeof getCookie>[0]): Promise<RetailAudience> {
  const session = getCookie(event, 'ikona_session')
  if (retailSessionRetired(session)) {
    return GUEST_AUDIENCE
  }
  const resolved = await resolveRetailAudience({
    env: shopifyEnv(),
    siteUrl: String(useRuntimeConfig().public.siteUrl),
    cookies: {
      session,
      refresh: getCookie(event, 'ikona_refresh'),
      idToken: getCookie(event, 'ikona_id_token'),
      customer: getCookie(event, 'ikona_customer'),
    },
  })
  applyPlannedCookies(event, resolved.cookies)
  if (resolved.retire) {
    retireRetailSession(session)
  }
  return resolved.audience
}
