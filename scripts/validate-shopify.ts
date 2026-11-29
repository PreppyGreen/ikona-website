import { normaliseStoreDomain } from '../shared/shopify/config.ts'
import { validateDevelopmentStore } from '../shared/shopify/live.ts'

const domain = normaliseStoreDomain(process.env.NUXT_SHOPIFY_STORE_DOMAIN)
if (domain && domain !== 'ikona-development.myshopify.com') {
  process.stderr.write('Refusing to call Shopify because the store domain is not the IKONA development store.\n')
  process.exit(2)
}

const report = await validateDevelopmentStore(process.env)
process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
const finished = report.source !== 'not-called' && report.checks.every(item => item.status === 'passed')
process.exit(finished ? 0 : 2)
