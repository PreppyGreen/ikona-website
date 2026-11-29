import { accountDevUiEnabled } from '../../../shared/shopify/oauth'
import { refreshCustomerSession } from '../../services/shopify/customer-account'
import { applyAccountResult, shopifyEnv } from '../../utils/account-response'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  if (!accountDevUiEnabled(String(config.public.environment), config.public.accountDevUi)) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  const result = await refreshCustomerSession({
    env: shopifyEnv(),
    siteUrl: String(config.public.siteUrl),
    force: true,
    cookies: {
      session: getCookie(event, 'ikona_session'),
      refresh: getCookie(event, 'ikona_refresh'),
      idToken: getCookie(event, 'ikona_id_token'),
      customer: getCookie(event, 'ikona_customer'),
    },
  })
  if (result.body.status === 'signed-in') {
    result.body = {
      status: 'signed-in',
      accessTokenRotated: result.body.accessTokenRotated === true,
      refreshTokenRotated: result.body.refreshTokenRotated === true,
      expiresAt: result.body.expiresAt,
      refreshAvailable: result.body.refreshAvailable,
    }
  }
  return applyAccountResult(event, result)
})
