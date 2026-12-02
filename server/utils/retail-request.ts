import { GUEST_AUDIENCE, type RetailAudience } from '../../shared/shopify/retail-identity'
import { resolveRetailAudience } from '../services/shopify/retail-audience'
import { retailSessionRetired, retireRetailSession } from '../services/shopify/retail-session'
import { applyPlannedCookies, shopifyEnv } from './account-response'

/** The buyer address Shopify uses to keep a server-side checkout signed in. A loopback address is not forwarded. */
export function retailBuyerIp(event: Parameters<typeof getCookie>[0]): string | null {
  const forwarded = getRequestHeader(event, 'x-forwarded-for')?.split(',')[0]?.trim() ?? ''
  const address = forwarded || getRequestIP(event) || ''
  if (!address || address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1') {
    return null
  }
  return address
}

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
