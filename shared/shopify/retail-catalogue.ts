import catalogue from '../../config/catalogue/products.json'
import { shadePhotographs } from '../content/shade-photography.ts'

export interface RetailMoney {
  amount: string
  currencyCode: string
}

export interface RetailVariantNode {
  id: string
  availableForSale: boolean
  selectedOptions: { name: string, value: string }[]
  price: RetailMoney
}

export interface RetailMetafield {
  value: string
  type: string
}

export interface RetailProductNode {
  id: string
  handle: string
  title: string
  description: string
  options: { name: string, values: string[] }[]
  metafield?: RetailMetafield | null
  variants: {
    pageInfo: { hasNextPage: boolean }
    nodes: RetailVariantNode[]
  }
}

export interface RetailCollectionQuery {
  collection: {
    id: string
    title: string
    handle: string
    description: string
    products: {
      pageInfo: { hasNextPage: boolean }
      nodes: RetailProductNode[]
    }
  } | null
}

export interface RetailChoice {
  name: string
  label: string
  available: boolean
  shadeHandle: string | null
}

export interface RetailProduct {
  handle: string
  title: string
  description: string | null
  startingPrice: string | null
  available: boolean
  incomplete: boolean
  shades: RetailChoice[]
  lengths: RetailChoice[]
  packWeight: string | null
  packWeightSource: 'shopify' | 'catalogue' | null
}

export interface RetailCollection {
  handle: string
  title: string
  description: string | null
  incomplete: boolean
  products: RetailProduct[]
}

interface CatalogueProduct {
  handle: string
  hairWeightGrams: number
  prices?: Record<string, string>
}

export function configuredLengthMarks(lengths: string[] = (catalogue as { lengths: string[] }).lengths) {
  return lengths.flatMap((label) => {
    const inches = Number.parseInt(label, 10)
    if (!Number.isInteger(inches)) {
      return []
    }
    return [{ inches, centimetres: Math.round(inches * 2.54), scale: inches / 24 }]
  })
}

export function configuredPackWeights(products: Pick<CatalogueProduct, 'handle' | 'hairWeightGrams'>[] = (catalogue as { products: CatalogueProduct[] }).products): Record<string, string> {
  return Object.fromEntries(products.map(product => [product.handle, `${product.hairWeightGrams} g per pack`]))
}

export function packWeightFromMetafield(field: RetailMetafield | null | undefined): string | null {
  if (!field || field.type !== 'weight' || !field.value) {
    return null
  }
  try {
    const parsed = JSON.parse(field.value) as { value?: unknown, unit?: unknown }
    if (parsed.unit !== 'GRAMS' || typeof parsed.value !== 'number' || !Number.isInteger(parsed.value) || parsed.value <= 0) {
      return null
    }
    return `${parsed.value} g per pack`
  }
  catch {
    return null
  }
}

function clean(value: string | null | undefined): string | null {
  const text = value?.trim() ?? ''
  return text.length > 0 ? text : null
}

function moneyAmount(amount: string): string | null {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(amount)
  if (!match) {
    return null
  }
  return `${match[1]}.${(match[2] ?? '').padEnd(2, '0')}`
}

function pence(amount: string): number | null {
  const normalised = moneyAmount(amount)
  if (!normalised) {
    return null
  }
  const [whole, fraction] = normalised.split('.')
  return Number(whole) * 100 + Number(fraction)
}

function optionName(name: string): 'shade' | 'length' | null {
  if (/colour|color|shade/i.test(name)) {
    return 'shade'
  }
  if (/length/i.test(name)) {
    return 'length'
  }
  return null
}

function lengthLabel(value: string): string {
  const inches = /^(\d+(?:\.\d+)?)\s*(?:"|in|inch|inches)?$/i.exec(value.trim())
  return inches ? `${inches[1]} inch` : value.trim()
}

function shadeHandle(name: string): string | null {
  const match = shadePhotographs.find(shade => shade.name.localeCompare(name, 'en-GB', { sensitivity: 'accent' }) === 0)
  return match?.handle ?? null
}

function choices(variants: RetailVariantNode[], kind: 'shade' | 'length'): RetailChoice[] {
  const grouped = new Map<string, boolean>()
  for (const variant of variants) {
    const selected = variant.selectedOptions.find(option => optionName(option.name) === kind)
    if (!selected) {
      continue
    }
    grouped.set(selected.value, (grouped.get(selected.value) ?? false) || variant.availableForSale)
  }
  return [...grouped.entries()]
    .map(([name, available]) => ({
      name,
      label: kind === 'length' ? lengthLabel(name) : name,
      available,
      shadeHandle: kind === 'shade' ? shadeHandle(name) : null,
    }))
    .sort((left, right) => {
      if (kind === 'shade' && left.shadeHandle && right.shadeHandle) {
        const leftOrder = shadePhotographs.find(shade => shade.handle === left.shadeHandle)?.displayOrder ?? 0
        const rightOrder = shadePhotographs.find(shade => shade.handle === right.shadeHandle)?.displayOrder ?? 0
        return leftOrder - rightOrder
      }
      return left.label.localeCompare(right.label, 'en-GB', { numeric: true })
    })
}

function lowestGbp(variants: RetailVariantNode[], onlyAvailable: boolean): string | null {
  const amounts = variants
    .filter(variant => variant.price.currencyCode === 'GBP' && (!onlyAvailable || variant.availableForSale))
    .map(variant => ({ amount: moneyAmount(variant.price.amount), pence: pence(variant.price.amount) }))
    .filter((item): item is { amount: string, pence: number } => item.amount !== null && item.pence !== null)
  const lowest = amounts.reduce<{ amount: string, pence: number } | null>((current, item) => {
    if (!current || item.pence < current.pence) {
      return item
    }
    return current
  }, null)
  return lowest?.amount ?? null
}

export function mapRetailProduct(product: RetailProductNode, packWeights: Record<string, string>): RetailProduct {
  const incomplete = product.variants.pageInfo.hasNextPage
  const available = product.variants.nodes.some(variant => variant.availableForSale)
  const shopifyWeight = packWeightFromMetafield(product.metafield)
  const catalogueWeight = packWeights[product.handle] ?? null
  return {
    handle: product.handle,
    title: product.title,
    description: clean(product.description),
    startingPrice: incomplete ? null : lowestGbp(product.variants.nodes, available),
    available,
    incomplete,
    shades: choices(product.variants.nodes, 'shade'),
    lengths: choices(product.variants.nodes, 'length'),
    packWeight: shopifyWeight ?? catalogueWeight,
    packWeightSource: shopifyWeight ? 'shopify' : catalogueWeight ? 'catalogue' : null,
  }
}

/** Replaces collection variant amounts only with Shopify contextual amounts for those variant ids. */
export function applyProfessionalCollectionPrices(data: RetailCollectionQuery, amounts: ReadonlyMap<string, string>): { data: RetailCollectionQuery, applied: boolean } {
  const collection = data.collection
  if (!collection) {
    return { data, applied: false }
  }
  let applied = false
  const nodes = collection.products.nodes.map(product => ({
    ...product,
    variants: {
      ...product.variants,
      nodes: product.variants.nodes.map((variant) => {
        const amount = amounts.get(variant.id)
        if (!amount || variant.price.currencyCode !== 'GBP' || variant.price.amount === amount) {
          return variant
        }
        applied = true
        return { ...variant, price: { amount, currencyCode: variant.price.currencyCode } }
      }),
    },
  }))
  if (!applied) {
    return { data, applied: false }
  }
  return {
    applied: true,
    data: {
      collection: {
        ...collection,
        products: { ...collection.products, nodes },
      },
    },
  }
}

export function mapRetailCollection(data: RetailCollectionQuery, packWeights: Record<string, string> = configuredPackWeights()): RetailCollection | null {
  const collection = data.collection
  if (!collection) {
    return null
  }
  return {
    handle: collection.handle,
    title: collection.title,
    description: clean(collection.description),
    incomplete: collection.products.pageInfo.hasNextPage,
    products: collection.products.nodes.map(product => mapRetailProduct(product, packWeights)),
  }
}
