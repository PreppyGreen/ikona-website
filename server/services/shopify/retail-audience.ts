import type { RetailAudience } from '../../../shared/shopify/retail-identity'
import { GUEST_AUDIENCE, RELEASED_GUEST_AUDIENCE } from '../../../shared/shopify/retail-identity'
import type { PlannedCookie } from '../../../shared/shopify/session'
import { openCustomerSession, readProfessionalEligibility } from './customer-account'
import { retailSessionRetired } from './retail-session'
import type { ShopifyEnv } from '../../../shared/shopify/config'

export async function resolveRetailAudience(input: {
  env: ShopifyEnv
  siteUrl: string
  cookies: { session?: string, refresh?: string, idToken?: string, customer?: string }
  fetchImpl?: typeof fetch
}): Promise<{ audience: RetailAudience, cookies: PlannedCookie[], retire: boolean }> {
  if (retailSessionRetired(input.cookies.session)) {
    return { audience: GUEST_AUDIENCE, cookies: [], retire: false }
  }
  const hasSession = Boolean(input.cookies.session || input.cookies.refresh || input.cookies.idToken || input.cookies.customer)
  if (!hasSession) {
    return { audience: GUEST_AUDIENCE, cookies: [], retire: false }
  }
  const opened = await openCustomerSession(input)
  if (!opened.session) {
    if (opened.result.body.status === 'not-configured') {
      return { audience: { signedIn: false, accessToken: null, preserve: true }, cookies: [], retire: false }
    }
    const status = opened.result.body.status
    const ending = status === 'signed-out' || status === 'reauthenticate'
    return { audience: ending ? RELEASED_GUEST_AUDIENCE : GUEST_AUDIENCE, cookies: opened.result.cookies, retire: ending }
  }
  const eligibility = await readProfessionalEligibility({
    env: input.env,
    siteUrl: input.siteUrl,
    session: opened.session,
    fetchImpl: input.fetchImpl,
  })
  if (!eligibility.eligible && eligibility.reason === 'unreadable') {
    return {
      audience: { signedIn: true, accessToken: opened.session.accessToken, preserve: true },
      cookies: opened.result.cookies,
      retire: false,
    }
  }
  return {
    audience: {
      signedIn: true,
      accessToken: opened.session.accessToken,
      companyLocationId: eligibility.eligible ? eligibility.locationId : null,
    },
    cookies: opened.result.cookies,
    retire: false,
  }
}
