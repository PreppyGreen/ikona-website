import { accountDevUiEnabled } from '../../../shared/shopify/oauth'
import { runProfessionalValidation } from '../../services/shopify/professional-validation'
import { applyAccountResult, shopifyEnv } from '../../utils/account-response'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  if (!accountDevUiEnabled(String(config.public.environment), config.public.accountDevUi)) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
  const context = event.context as { ikonaTradePricing?: boolean }
  context.ikonaTradePricing = true
  const body = await readBody(event).catch(() => undefined)
  const browserLocationId = body && typeof body === 'object' && 'companyLocationId' in body
    ? (body as { companyLocationId?: unknown }).companyLocationId
    : undefined
  const result = await runProfessionalValidation({
    env: shopifyEnv(),
    siteUrl: String(config.public.siteUrl),
    cookies: {
      session: getCookie(event, 'ikona_session'),
      refresh: getCookie(event, 'ikona_refresh'),
      idToken: getCookie(event, 'ikona_id_token'),
      customer: getCookie(event, 'ikona_customer'),
    },
    browserLocationId,
  })
  return applyAccountResult(event, result)
})
