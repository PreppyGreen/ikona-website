import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { decimalAmount } from '../../../shared/shopify/basket'
import {
  assessContextualPrices,
  browserLocationDecision,
  cacheIsolationReport,
  catalogueRetailSkus,
  reportExposesCredentials,
  type ValidationPrice,
} from '../../../shared/shopify/professional-validation'
import { sanitiseShopifyText } from '../../../shared/shopify/sanitize'
import type { AccountResult } from './customer-account'
import { readDevelopmentBasket, restoreDevelopmentBasket, updateDevelopmentBasketLines } from './basket'
import { createAuthenticatedProfessionalBasket, readAuthenticatedProfessionalPrices } from './professional-prices'

function readCatalogue(): { products: { code: string, prices: Record<string, string>, shadesByLength: Record<string, string[]> }[] } | null {
  const candidates = [
    resolve(process.cwd(), 'config/catalogue/products.json'),
    resolve(dirname(fileURLToPath(import.meta.url)), '../../../config/catalogue/products.json'),
  ]
  for (const path of candidates) {
    try {
      return JSON.parse(readFileSync(path, 'utf8')) as { products: { code: string, prices: Record<string, string>, shadesByLength: Record<string, string[]> }[] }
    }
    catch {
      continue
    }
  }
  return null
}

const ISSUED_CHECKOUT = 'Shopify may still open a checkout URL that was issued earlier. This response does not return one, and it does not show whether that earlier URL still works.'

function isPrice(value: unknown): value is ValidationPrice {
  if (!value || typeof value !== 'object') {
    return false
  }
  const price = value as ValidationPrice
  return typeof price.sku === 'string'
    && typeof price.retail?.amount === 'string'
    && typeof price.retail.currencyCode === 'string'
    && (price.professional === null || (typeof price.professional?.amount === 'string' && typeof price.professional.currencyCode === 'string'))
}

export async function runProfessionalValidation(input: {
  env: Parameters<typeof readAuthenticatedProfessionalPrices>[0]['env']
  siteUrl: string
  cookies: { session?: string, refresh?: string, idToken?: string, customer?: string }
  browserLocationId: unknown
  fetchImpl?: typeof fetch
}): Promise<AccountResult> {
  const catalogue = readCatalogue()
  if (!catalogue) {
    return { status: 500, body: { status: 'incomplete' }, cookies: [] }
  }
  const prices = await readAuthenticatedProfessionalPrices(input)
  if (prices.status !== 200 || !Array.isArray(prices.body.prices)) {
    return prices
  }
  const actual = prices.body.prices.filter(isPrice)
  const professional = prices.body.professional as { eligible?: boolean, reason?: string, locationName?: string | null } | undefined
  const eligible = professional?.eligible === true
  const assessment = assessContextualPrices({
    expectedRetail: catalogueRetailSkus(catalogue.products),
    actual,
    eligible,
  })
  const suppliedLocation = typeof input.browserLocationId === 'string' && input.browserLocationId.startsWith('gid://shopify/CompanyLocation/')
  const report: Record<string, unknown> = {
    status: 'ok',
    ...assessment,
    professional: {
      eligible,
      reason: typeof professional?.reason === 'string' ? professional.reason : 'unreadable',
      locationName: eligible && typeof professional?.locationName === 'string' ? professional.locationName : null,
    },
    unauthorisedLocationRejected: suppliedLocation,
    browserLocationUsed: browserLocationDecision(input.browserLocationId, null).usedBrowserLocation,
    cache: cacheIsolationReport(),
    basketQuantity: 'not-run',
    basketRestoration: 'not-run',
    checkoutUrlReturned: false,
    issuedCheckout: ISSUED_CHECKOUT,
  }
  let cookies = prices.cookies
  if (!eligible) {
    const retailBasket = await createAuthenticatedProfessionalBasket({ ...input, lines: undefined })
    cookies = retailBasket.cookies.length > 0 ? retailBasket.cookies : cookies
    report.basketStatus = retailBasket.body.status
    report.checkoutUrlReturned = typeof retailBasket.body.checkoutUrl === 'string' && retailBasket.body.checkoutUrl.length > 0
  }
  else {
    const held = { id: '' }
    const created = await createAuthenticatedProfessionalBasket({ ...input, lines: undefined, retainCartId: held })
    cookies = created.cookies.length > 0 ? created.cookies : cookies
    report.basketStatus = created.body.status
    if (created.status === 200 && held.id.length > 0) {
      const current = await readDevelopmentBasket(input.env, held.id, input.fetchImpl)
      const line = current.basket?.lines.find(item => item.sku === 'IK-GW-20-001')
      const approvedLocationId = current.basket?.purchasingLocationId ?? null
      const professionalAmount = actual.find(price => price.sku === 'IK-GW-20-001')?.professional?.amount
      if (line && professionalAmount && approvedLocationId) {
        const updated = await updateDevelopmentBasketLines(input.env, held.id, [{ id: line.id, quantity: 2 }], input.fetchImpl)
        const reread = updated.basket ? await readDevelopmentBasket(input.env, held.id, input.fetchImpl) : updated
        const changed = reread.basket?.lines.find(item => item.sku === 'IK-GW-20-001')
        const quantityPassed = changed?.quantity === 2
          && reread.basket?.purchasingLocationId === approvedLocationId
          && decimalAmount(changed.unitPrice?.amount) === decimalAmount(professionalAmount)
          && changed.unitPrice?.currencyCode === 'GBP'
          && updated.userErrors.length === 0
        report.basketQuantity = quantityPassed ? 'passed' : 'failed'
        if (!quantityPassed) {
          report.basketMessages = [...updated.userErrors, ...reread.userErrors].map(message => sanitiseShopifyText(message, []))
        }
      }
      else {
        report.basketQuantity = 'failed'
      }
      const retailBySku = Object.fromEntries(actual.map(price => [price.sku, price.retail.amount]))
      const restored = await restoreDevelopmentBasket(input.env, held.id, retailBySku, input.fetchImpl)
      report.basketRestoration = restored.invalidated ? 'invalidated' : 'restored'
      report.checkoutUrlReturned = false
    }
  }
  if (reportExposesCredentials(report)) {
    return { status: 500, body: { status: 'rejected', reason: 'diagnostics' }, cookies }
  }
  return { status: 200, body: report, cookies }
}
