import { DEVELOPMENT_STORE_DOMAIN } from '../shared/shopify/catalogue-provision.ts'
import { normaliseStoreDomain } from '../shared/shopify/config.ts'
import { validateDevelopmentStore } from '../shared/shopify/live.ts'

const domain = normaliseStoreDomain(process.env.NUXT_SHOPIFY_STORE_DOMAIN)
if (domain !== DEVELOPMENT_STORE_DOMAIN) {
  process.stderr.write('Refusing to call Shopify because the store domain is not the IKONA development store.\n')
  process.exit(2)
}
if (process.env.NUXT_SHOPIFY_LIVE_WRITE !== 'true') {
  process.stderr.write('Set NUXT_SHOPIFY_LIVE_WRITE=true to create development-store baskets. No Shopify changes were made.\n')
  process.exit(2)
}

const report = await validateDevelopmentStore(process.env)
process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
const basket = report.checks.find(item => item.name === 'basket')
process.exit(basket?.status === 'passed' ? 0 : 2)
