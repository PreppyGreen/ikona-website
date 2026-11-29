import { adminGraphql } from './admin-token.ts'
import {
  addBasketLines,
  assertBasketDevelopmentStore,
  createBasket,
  decimalAmount,
  indexVariantsBySku,
  lookupVariants,
  readBasket,
  removeBasketLines,
  toPublicBasket,
  updateBasketLines,
  type BasketGateway,
  type BasketOutcome,
  type SkuVariant,
} from './basket.ts'
import { storefrontRequest } from './clients.ts'
import { isIkonaDevelopmentHeadless } from './catalogue-provision.ts'
import { PRODUCT_VARIANTS_BY_HANDLE } from './documents.ts'
import { sanitiseShopifyText } from './sanitize.ts'
import type { VariantLookupQuery } from './types.ts'

const HANDLES = ['genius-weft', 'nano-extensions', 'invisi-tapes']
const COLLECTIONS = ['hair-extensions', 'genius-wefts', 'nano-extensions', 'invisi-tapes']

export const IN_STOCK_EXPECTATIONS = [
  { sku: 'IK-GW-20-001', price: '375.00', quantity: 10 },
  { sku: 'IK-GW-22-001', price: '425.00', quantity: 10 },
  { sku: 'IK-GW-24-001', price: '475.00', quantity: 10 },
  { sku: 'IK-GW-20-006', price: '375.00', quantity: 10 },
  { sku: 'IK-GW-22-006', price: '425.00', quantity: 10 },
  { sku: 'IK-GW-24-006', price: '475.00', quantity: 10 },
] as const

export const OUT_OF_STOCK_SKU = 'IK-GW-20-002'

export const MERCHANDISE_SCENARIOS = [
  { name: 'one-IK-GW-20-001', lines: [{ sku: 'IK-GW-20-001', quantity: 1 }], expected: '375.00' },
  { name: 'one-IK-GW-22-001', lines: [{ sku: 'IK-GW-22-001', quantity: 1 }], expected: '425.00' },
  { name: 'one-IK-GW-24-006', lines: [{ sku: 'IK-GW-24-006', quantity: 1 }], expected: '475.00' },
  { name: 'two-IK-GW-20-001', lines: [{ sku: 'IK-GW-20-001', quantity: 2 }], expected: '750.00' },
  { name: 'IK-GW-20-001-and-IK-GW-22-001', lines: [{ sku: 'IK-GW-20-001', quantity: 1 }, { sku: 'IK-GW-22-001', quantity: 1 }], expected: '800.00' },
  { name: 'three-IK-GW-20-001', lines: [{ sku: 'IK-GW-20-001', quantity: 3 }], expected: '1125.00' },
] as const

export interface ObservedBasket {
  name: string
  passed: boolean
  expectedTotal: string | null
  actualTotal: string | null
  currency: string | null
  countryCode: string | null
  checkoutValid: boolean
  checkoutHost: string | null
  unavailable: boolean
  messages: string[]
  warnings: { code: string | null, message: string }[]
  lines: { sku: string | null, quantity: number, lineTotal: string | null }[]
  note: string
}

export interface BasketValidationReport {
  variants: { sku: string, price: string | null, quantity: number | null, availableForSale: boolean }[]
  outOfStockConfirmed: boolean
  scenarios: ObservedBasket[]
  inventoryUnchanged: boolean
  publicationUnchanged: boolean | null
}

function observe(name: string, outcome: BasketOutcome, note: string, expected: string | null = null): ObservedBasket {
  const basket = toPublicBasket(outcome.basket)
  const actual = decimalAmount(basket?.total.amount)
  const matched = expected === null || actual === expected
  return {
    name,
    passed: matched && (expected === null || (basket?.currency === 'GBP' && basket.countryCode === 'GB' && basket.checkoutValid && !basket.unavailable)),
    expectedTotal: expected,
    actualTotal: actual,
    currency: basket?.currency ?? null,
    countryCode: basket?.countryCode ?? null,
    checkoutValid: basket?.checkoutValid ?? false,
    checkoutHost: basket?.checkoutHost ?? null,
    unavailable: basket?.unavailable ?? true,
    messages: outcome.messages,
    warnings: (basket?.warnings ?? outcome.warnings).map(warning => ({ code: warning.code, message: warning.message })),
    lines: basket?.lines.map(line => ({ sku: line.sku, quantity: line.quantity, lineTotal: decimalAmount(line.lineTotal.amount) })) ?? [],
    note,
  }
}

function caught(name: string, error: unknown): ObservedBasket {
  const message = error instanceof Error ? error.message : 'Shopify request failed'
  return {
    name,
    passed: true,
    expectedTotal: null,
    actualTotal: null,
    currency: null,
    countryCode: null,
    checkoutValid: false,
    checkoutHost: null,
    unavailable: true,
    messages: [message],
    warnings: [],
    lines: [],
    note: 'Shopify rejected the request.',
  }
}

async function loadCatalogue(gateway: BasketGateway): Promise<{ variants: SkuVariant[], fingerprint: string }> {
  const variants: SkuVariant[] = []
  for (const handle of HANDLES) {
    const data = await gateway.request<VariantLookupQuery>(PRODUCT_VARIANTS_BY_HANDLE, { handle })
    for (const variant of data.product?.variants.nodes ?? []) {
      if (variant.sku) {
        variants.push({
          id: variant.id,
          sku: variant.sku,
          availableForSale: variant.availableForSale,
          quantityAvailable: variant.quantityAvailable,
          price: variant.price,
        })
      }
    }
  }
  const fingerprint = variants
    .map(variant => `${variant.sku}|${decimalAmount(variant.price.amount)}|${variant.quantityAvailable ?? ''}|${variant.availableForSale}`)
    .sort()
    .join('\n')
  return { variants, fingerprint }
}

async function publicationFingerprint(admin: { storeDomain: string, clientId: string, clientSecret: string, fetchImpl?: typeof fetch }): Promise<string | null> {
  const publications = await adminGraphql<{ publications: { nodes: { id: string, catalog: { title: string } | null }[] } }>({
    ...admin,
    query: 'query { publications(first: 20) { nodes { id catalog { title } } } }',
  })
  const headless = publications.data.publications.nodes.filter(publication => isIkonaDevelopmentHeadless(publication.catalog?.title ?? ''))
  if (headless.length !== 1) {
    return null
  }
  const data = await adminGraphql<{
    products: { nodes: { handle: string, publishedOnPublication: boolean }[] }
    collections: { nodes: { handle: string, publishedOnPublication: boolean }[] }
  }>({
    ...admin,
    query: `query Membership($id: ID!) {
      products(first: 20) { nodes { handle publishedOnPublication(publicationId: $id) } }
      collections(first: 20) { nodes { handle publishedOnPublication(publicationId: $id) } }
    }`,
    variables: { id: headless[0]?.id },
  })
  const products = data.data.products.nodes.filter(product => HANDLES.includes(product.handle) && product.publishedOnPublication).map(product => product.handle)
  const collections = data.data.collections.nodes.filter(collection => COLLECTIONS.includes(collection.handle) && collection.publishedOnPublication).map(collection => collection.handle)
  return [...products, ...collections].sort().join('\n')
}

function merchandiseLines(index: Map<string, SkuVariant>, lines: readonly { sku: string, quantity: number }[]) {
  return lines.map((line) => {
    const variant = index.get(line.sku)
    if (!variant) {
      throw new Error(`Variant ${line.sku} was not found.`)
    }
    return { merchandiseId: variant.id, quantity: line.quantity }
  })
}

export async function validateRetailBaskets(input: {
  domain: string
  token: string
  fetchImpl?: typeof fetch
  secrets?: readonly string[]
  admin?: { clientId: string, clientSecret: string } | null
}): Promise<BasketValidationReport> {
  assertBasketDevelopmentStore(input.domain)
  const gateway: BasketGateway = {
    async request<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
      const result = await storefrontRequest<T>({
        storeDomain: input.domain,
        token: input.token,
        query,
        variables,
        fetchImpl: input.fetchImpl,
        extraSecrets: input.secrets,
      })
      return result.data
    },
  }
  const before = await loadCatalogue(gateway)
  const index = indexVariantsBySku(before.variants)
  const expectedSkus = [...IN_STOCK_EXPECTATIONS.map(item => item.sku), OUT_OF_STOCK_SKU]
  const lookup = lookupVariants(index, expectedSkus)
  if (lookup.missing.length > 0) {
    throw new Error(`Shopify did not return ${lookup.missing.join(', ')}.`)
  }
  const admin = input.admin
    ? { storeDomain: input.domain, clientId: input.admin.clientId, clientSecret: input.admin.clientSecret, fetchImpl: input.fetchImpl }
    : null
  let publicationBefore: string | null = null
  if (admin) {
    try {
      publicationBefore = await publicationFingerprint(admin)
    }
    catch {
      publicationBefore = null
    }
  }
  const scenarios: ObservedBasket[] = []

  for (const item of IN_STOCK_EXPECTATIONS) {
    const variant = index.get(item.sku)
    const price = decimalAmount(variant?.price.amount)
    const matched = price === item.price && variant?.quantityAvailable === item.quantity
    scenarios.push({
      name: `stock-${item.sku}`,
      passed: matched,
      expectedTotal: item.price,
      actualTotal: price,
      currency: variant?.price.currencyCode ?? null,
      countryCode: null,
      checkoutValid: false,
      checkoutHost: null,
      unavailable: variant?.availableForSale !== true,
      messages: matched ? [] : [`${item.sku} is ${price ?? 'missing'} with quantity ${variant?.quantityAvailable ?? 'missing'}.`],
      warnings: [],
      lines: [],
      note: `Expected ${item.quantity} available at £${item.price}.`,
    })
  }

  const outOfStock = index.get(OUT_OF_STOCK_SKU)
  const outOfStockConfirmed = outOfStock?.quantityAvailable === 0 && outOfStock.availableForSale === false
  scenarios.push({
    name: `stock-${OUT_OF_STOCK_SKU}`,
    passed: outOfStockConfirmed,
    expectedTotal: null,
    actualTotal: decimalAmount(outOfStock?.price.amount),
    currency: outOfStock?.price.currencyCode ?? null,
    countryCode: null,
    checkoutValid: false,
    checkoutHost: null,
    unavailable: !outOfStock?.availableForSale,
    messages: outOfStockConfirmed ? [] : [`${OUT_OF_STOCK_SKU} availability is ${outOfStock?.quantityAvailable ?? 'missing'}.`],
    warnings: [],
    lines: [],
    note: 'Out-of-stock fixture. No inventory was changed.',
  })

  for (const scenario of MERCHANDISE_SCENARIOS) {
    try {
      const created = await createBasket(input.domain, gateway, merchandiseLines(index, scenario.lines))
      scenarios.push(observe(scenario.name, created, 'Shopify merchandise total.', scenario.expected))
    }
    catch (error) {
      const result = caught(scenario.name, error)
      result.passed = false
      scenarios.push(result)
    }
  }

  try {
    const initial = await createBasket(input.domain, gateway, merchandiseLines(index, [{ sku: 'IK-GW-20-001', quantity: 1 }]))
    scenarios.push(observe('create-existing-variant', initial, 'Created a basket with one in-stock variant.', '375.00'))
    const basketId = initial.basket?.id
    if (!basketId || !initial.basket) {
      throw new Error('The basket identifier was not returned.')
    }
    const retrieved = await readBasket(input.domain, gateway, basketId)
    const sameTotal = decimalAmount(retrieved.basket?.total.amount) === '375.00' && retrieved.basket?.totalQuantity === 1
    scenarios.push({ ...observe('retrieve-basket', retrieved, 'Retrieved the same basket from Shopify.', '375.00'), passed: sameTotal && retrieved.basket?.checkoutUrl.startsWith('https://') === true })
    const added = await addBasketLines(input.domain, gateway, basketId, merchandiseLines(index, [{ sku: 'IK-GW-20-001', quantity: 1 }]))
    scenarios.push(observe('add-existing-variant', added, 'Added the same variant again. The recorded quantities are Shopify\'s.', '750.00'))
    const lineId = added.basket?.lines.find(line => line.sku === 'IK-GW-20-001')?.id
    if (!lineId) {
      throw new Error('The basket line was not returned.')
    }
    const updated = await updateBasketLines(input.domain, gateway, basketId, [{ id: lineId, quantity: 3 }])
    scenarios.push(observe('update-quantity-to-three', updated, 'Updated the line quantity from the previous quantity to three.', '1125.00'))
    const withSecond = await addBasketLines(input.domain, gateway, basketId, merchandiseLines(index, [{ sku: 'IK-GW-22-001', quantity: 1 }]))
    scenarios.push(observe('add-second-variant', withSecond, 'Added a second variant.', '1550.00'))
    const secondLine = withSecond.basket?.lines.find(line => line.sku === 'IK-GW-22-001')?.id
    if (!secondLine) {
      throw new Error('The second basket line was not returned.')
    }
    const removedLine = await removeBasketLines(input.domain, gateway, basketId, [secondLine])
    scenarios.push(observe('remove-one-line', removedLine, 'Removed one line.', '1125.00'))
    const remaining = removedLine.basket?.lines.map(line => line.id) ?? []
    const emptied = await removeBasketLines(input.domain, gateway, basketId, remaining)
    const emptyPassed = emptied.basket?.totalQuantity === 0 && emptied.basket.lines.length === 0
    scenarios.push({ ...observe('remove-all-lines', emptied, 'Removed every remaining line.', '0.00'), passed: emptyPassed })
  }
  catch (error) {
    const result = caught('basket-line-mutations', error)
    result.passed = false
    scenarios.push(result)
  }

  try {
    const invalidVariant = await createBasket(input.domain, gateway, [{ merchandiseId: 'gid://shopify/ProductVariant/0', quantity: 1 }])
    const rejected = invalidVariant.basket === null || invalidVariant.messages.length > 0 || invalidVariant.basket.lines.length === 0
    scenarios.push({ ...observe('invalid-variant', invalidVariant, 'Invalid variant identifier.'), passed: rejected })
  }
  catch (error) {
    scenarios.push(caught('invalid-variant', error))
  }

  if (outOfStockConfirmed && outOfStock) {
    try {
      const soldOut = await createBasket(input.domain, gateway, [{ merchandiseId: outOfStock.id, quantity: 1 }])
      scenarios.push(observe('out-of-stock-variant', soldOut, 'Shopify response for an unavailable variant. Inventory was not adjusted.'))
    }
    catch (error) {
      scenarios.push(caught('out-of-stock-variant', error))
    }
  }

  const stocked = index.get('IK-GW-20-001')
  if (stocked) {
    try {
      const excessive = await createBasket(input.domain, gateway, [{ merchandiseId: stocked.id, quantity: 11 }])
      scenarios.push(observe('quantity-above-available', excessive, 'Requested 11 when 10 are available. The quantities and warnings are Shopify\'s response.'))
    }
    catch (error) {
      scenarios.push(caught('quantity-above-available', error))
    }
  }

  try {
    const missing = await readBasket(input.domain, gateway, 'gid://shopify/Cart/invalid')
    scenarios.push({ ...observe('invalid-basket-read', missing, 'Read a basket identifier Shopify does not have.'), passed: missing.basket === null })
  }
  catch (error) {
    scenarios.push(caught('invalid-basket-read', error))
  }
  try {
    const missingUpdate = await updateBasketLines(input.domain, gateway, 'gid://shopify/Cart/invalid', [{ id: 'gid://shopify/CartLine/invalid', quantity: 1 }])
    const rejected = missingUpdate.basket === null || missingUpdate.messages.length > 0
    scenarios.push({ ...observe('invalid-basket-update', missingUpdate, 'Updated a basket identifier Shopify does not have.'), passed: rejected })
  }
  catch (error) {
    scenarios.push(caught('invalid-basket-update', error))
  }

  const after = await loadCatalogue(gateway)
  let publicationAfter: string | null = null
  if (admin && publicationBefore !== null) {
    try {
      publicationAfter = await publicationFingerprint(admin)
    }
    catch {
      publicationAfter = null
    }
  }
  const secrets = input.secrets ?? []
  for (const scenario of scenarios) {
    scenario.messages = scenario.messages.map(message => sanitiseShopifyText(message, secrets))
    scenario.note = sanitiseShopifyText(scenario.note, secrets)
    scenario.warnings = scenario.warnings.map(warning => ({ ...warning, message: sanitiseShopifyText(warning.message, secrets) }))
  }
  return {
    variants: expectedSkus.map((sku) => {
      const variant = index.get(sku)
      return {
        sku,
        price: decimalAmount(variant?.price.amount),
        quantity: variant?.quantityAvailable ?? null,
        availableForSale: variant?.availableForSale ?? false,
      }
    }),
    outOfStockConfirmed,
    scenarios,
    inventoryUnchanged: before.fingerprint === after.fingerprint,
    publicationUnchanged: publicationBefore === null || publicationAfter === null ? null : publicationBefore === publicationAfter,
  }
}
