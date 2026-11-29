import { accountDevUiEnabled } from '../../../shared/shopify/oauth'
import { createAuthenticatedProfessionalBasket } from '../../services/shopify/professional-prices'
import { applyAccountResult, shopifyEnv } from '../../utils/account-response'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  if (!accountDevUiEnabled(String(config.public.environment), config.public.accountDevUi)) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  const context = event.context as { ikonaTradePricing?: boolean }
  context.ikonaTradePricing = true
  const body = await readBody(event).catch(() => undefined)
  const lines = body && typeof body === 'object' && 'lines' in body
    ? (body as { lines?: unknown }).lines
    : undefined
  const result = await createAuthenticatedProfessionalBasket({
    env: shopifyEnv(),
    siteUrl: String(config.public.siteUrl),
    cookies: {
      session: getCookie(event, 'ikona_session'),
      refresh: getCookie(event, 'ikona_refresh'),
      idToken: getCookie(event, 'ikona_id_token'),
      customer: getCookie(event, 'ikona_customer'),
    },
    lines,
  })
  return applyAccountResult(event, result)
})
