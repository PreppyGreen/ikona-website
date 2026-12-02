import { shadePhotographs } from '../content/shade-photography.ts'
import { configuredPackWeights, packWeightFromMetafield, type RetailMetafield } from './retail-catalogue.ts'

export interface RetailProductMetafield {
  namespace: string
  key: string
  value: string
  type: string
}

export interface RetailProductVariantNode {
  id: string
  availableForSale: boolean
  quantityAvailable: number | null
  selectedOptions: { name: string, value: string }[]
  price: { amount: string, currencyCode: string }
}

export interface RetailProductQuery {
  shop?: { taxesIncluded: boolean } | null
  product: {
    id: string
    handle: string
    title: string
    description: string
    options: { name: string, values: string[] }[]
    metafields: (RetailProductMetafield | null)[]
    variants: {
      pageInfo: { hasNextPage: boolean }
      nodes: RetailProductVariantNode[]
    }
  } | null
}

export interface RetailDetailShade {
  value: string
  name: string
  shadeHandle: string | null
  available: boolean
}

export interface RetailDetailLength {
  value: string
  label: string
}

export interface RetailDetailVariant {
  shade: string
  length: string
  shadeName: string
  lengthLabel: string
  price: string | null
  available: boolean
  quantityAvailable: number | null
}

export interface RetailDetailSection {
  id: string
  title: string
  body: string
}

export interface RetailProductDetail {
  handle: string
  title: string
  description: string | null
  taxesIncluded: boolean
  packWeight: string | null
  incomplete: boolean
  shades: RetailDetailShade[]
  lengths: RetailDetailLength[]
  variants: RetailDetailVariant[]
  sections: RetailDetailSection[]
}

export interface ResolvedRetailVariant extends RetailDetailVariant {
  merchandiseId: string
}

export interface ResolvedRetailProduct extends Omit<RetailProductDetail, 'variants'> {
  variants: ResolvedRetailVariant[]
}

export interface RetailLineConfirmation {
  productTitle: string
  shade: string
  length: string
  quantity: number
  unitPrice: string | null
}

const INFORMATION_KEYS = ['hair_type', 'hair_quality', 'benefits', 'specifications'] as const
const APPLICATION_KEYS = ['application_method', 'application_guidance'] as const

function clean(value: string | null | undefined): string | null {
  const text = value?.replace(/\s+/g, ' ').trim() ?? ''
  return text.length > 0 ? text : null
}

function moneyAmount(amount: string): string | null {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(amount)
  if (!match) {
    return null
  }
  return `${match[1]}.${(match[2] ?? '').padEnd(2, '0')}`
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

function lengthValue(value: string): string {
  const inches = /^(\d+(?:\.\d+)?)/.exec(lengthLabel(value))
  return inches?.[1] ?? slug(value)
}

function slug(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function shadeHandle(name: string): string | null {
  const match = shadePhotographs.find(shade => shade.name.localeCompare(name, 'en-GB', { sensitivity: 'accent' }) === 0)
  return match?.handle ?? null
}

function shadeValue(name: string): string {
  return shadeHandle(name) ?? slug(name)
}

function collectRichText(node: unknown): string {
  if (!node || typeof node !== 'object') {
    return ''
  }
  const record = node as { type?: string, value?: unknown, children?: unknown[] }
  const own = typeof record.value === 'string' ? record.value : ''
  const children = Array.isArray(record.children) ? record.children.map(collectRichText).join('') : ''
  const combined = `${own}${children}`.trim()
  if (!combined) {
    return ''
  }
  if (record.type === 'paragraph' || record.type === 'list-item' || record.type === 'heading') {
    return `${combined}\n`
  }
  return combined
}

function fieldText(field: RetailProductMetafield | null | undefined): string | null {
  if (!field?.value) {
    return null
  }
  if (field.type === 'single_line_text_field' || field.type === 'multi_line_text_field') {
    return clean(field.value)
  }
  if (field.type === 'number_integer') {
    return /^\d+$/.test(field.value) && Number(field.value) > 0 ? field.value : null
  }
  if (field.type === 'list.single_line_text_field') {
    try {
      const parsed = JSON.parse(field.value) as unknown
      if (!Array.isArray(parsed)) {
        return null
      }
      const lines = parsed.filter((item): item is string => typeof item === 'string').map(item => item.trim()).filter(Boolean)
      return lines.length > 0 ? lines.join('\n') : null
    }
    catch {
      return null
    }
  }
  if (field.type === 'rich_text_field') {
    try {
      return clean(collectRichText(JSON.parse(field.value)))
    }
    catch {
      return null
    }
  }
  return null
}

function sectionBody(fields: (RetailProductMetafield | null)[], keys: readonly string[]): string | null {
  const parts = keys
    .map(key => fieldText(fields.find(field => field?.key === key) ?? null))
    .filter((part): part is string => part !== null)
  return parts.length > 0 ? parts.join('\n\n') : null
}

function sectionsFor(fields: (RetailProductMetafield | null)[]): RetailDetailSection[] {
  const sections: RetailDetailSection[] = []
  const information = sectionBody(fields, INFORMATION_KEYS)
  const pieces = fieldText(fields.find(field => field?.key === 'pieces_per_pack') ?? null)
  const informationBody = [information, pieces ? `Pieces per pack: ${pieces}` : null].filter((part): part is string => part !== null).join('\n\n')
  if (informationBody) {
    sections.push({ id: 'information', title: 'Information', body: informationBody })
  }
  const application = sectionBody(fields, APPLICATION_KEYS)
  if (application) {
    sections.push({ id: 'application', title: 'Application', body: application })
  }
  const aftercare = sectionBody(fields, ['aftercare'])
  if (aftercare) {
    sections.push({ id: 'aftercare', title: 'Aftercare', body: aftercare })
  }
  return sections
}

export function mapRetailProductDetail(data: RetailProductQuery, packWeights: Record<string, string> = configuredPackWeights()): ResolvedRetailProduct | null {
  const product = data.product
  if (!product) {
    return null
  }
  const fields = product.metafields ?? []
  const weight = fields.find(field => field?.key === 'hair_weight')
  const shopifyWeight = packWeightFromMetafield(weight ? { value: weight.value, type: weight.type } satisfies RetailMetafield : null)
  const variants: ResolvedRetailVariant[] = []
  for (const variant of product.variants.nodes) {
    const shadeOption = variant.selectedOptions.find(option => optionName(option.name) === 'shade')
    const lengthOption = variant.selectedOptions.find(option => optionName(option.name) === 'length')
    if (!shadeOption || !lengthOption) {
      continue
    }
    variants.push({
      merchandiseId: variant.id,
      shade: shadeValue(shadeOption.value),
      length: lengthValue(lengthOption.value),
      shadeName: shadeOption.value.trim(),
      lengthLabel: lengthLabel(lengthOption.value),
      price: variant.price.currencyCode === 'GBP' ? moneyAmount(variant.price.amount) : null,
      available: variant.availableForSale,
      quantityAvailable: variant.quantityAvailable,
    })
  }
  const shades = new Map<string, RetailDetailShade>()
  for (const variant of variants) {
    const current = shades.get(variant.shade)
    const handle = shadeHandle(variant.shadeName)
    shades.set(variant.shade, {
      value: variant.shade,
      name: variant.shadeName,
      shadeHandle: handle,
      available: (current?.available ?? false) || variant.available,
    })
  }
  const lengths = new Map<string, RetailDetailLength>()
  for (const variant of variants) {
    if (!lengths.has(variant.length)) {
      lengths.set(variant.length, { value: variant.length, label: variant.lengthLabel })
    }
  }
  return {
    handle: product.handle,
    title: product.title,
    description: clean(product.description),
    taxesIncluded: data.shop?.taxesIncluded === true,
    packWeight: shopifyWeight ?? packWeights[product.handle] ?? null,
    incomplete: product.variants.pageInfo.hasNextPage,
    shades: [...shades.values()].sort((left, right) => {
      const leftOrder = shadePhotographs.find(shade => shade.handle === left.shadeHandle)?.displayOrder ?? Number.MAX_SAFE_INTEGER
      const rightOrder = shadePhotographs.find(shade => shade.handle === right.shadeHandle)?.displayOrder ?? Number.MAX_SAFE_INTEGER
      return leftOrder - rightOrder || left.name.localeCompare(right.name, 'en-GB')
    }),
    lengths: [...lengths.values()].sort((left, right) => left.label.localeCompare(right.label, 'en-GB', { numeric: true })),
    variants,
    sections: sectionsFor(fields),
  }
}

/** Replaces a variant amount only with a Shopify contextual amount for that same variant. */
export function applyProfessionalProductPrices(product: ResolvedRetailProduct, amounts: ReadonlyMap<string, string>): { product: ResolvedRetailProduct, applied: boolean } {
  let applied = false
  const variants = product.variants.map((variant) => {
    const amount = amounts.get(variant.merchandiseId)
    if (!amount || amount === variant.price) {
      return variant
    }
    applied = true
    return { ...variant, price: amount }
  })
  return { product: applied ? { ...product, variants } : product, applied }
}

export function toPublicRetailProduct(product: ResolvedRetailProduct): RetailProductDetail {
  return {
    handle: product.handle,
    title: product.title,
    description: product.description,
    taxesIncluded: product.taxesIncluded,
    packWeight: product.packWeight,
    incomplete: product.incomplete,
    shades: product.shades,
    lengths: product.lengths,
    variants: product.variants.map(variant => ({
      shade: variant.shade,
      length: variant.length,
      shadeName: variant.shadeName,
      lengthLabel: variant.lengthLabel,
      price: variant.price,
      available: variant.available,
      quantityAvailable: variant.quantityAvailable,
    })),
    sections: product.sections,
  }
}

export function selectRetailVariant(product: Pick<RetailProductDetail, 'shades' | 'variants'>, requested: { shade?: string | null, length?: string | null } = {}): { shade: string, length: string } | null {
  if (product.variants.length === 0) {
    return null
  }
  const requestedShade = requested.shade?.trim().toLowerCase() ?? ''
  const matchedShade = product.shades.find(shade => shade.value.toLowerCase() === requestedShade || shade.name.toLowerCase() === requestedShade)
  const availableShade = product.shades.find(shade => shade.available)
  const shade = matchedShade?.value ?? availableShade?.value ?? product.shades[0]?.value ?? product.variants[0]?.shade
  if (!shade) {
    return null
  }
  const lengths = product.variants.filter(variant => variant.shade === shade)
  const requestedLength = requested.length?.trim().toLowerCase() ?? ''
  const matchedLength = lengths.find(variant => variant.length === requestedLength || variant.lengthLabel.toLowerCase() === requestedLength)
  const availableLength = lengths.find(variant => variant.available)
  const length = matchedLength?.length ?? availableLength?.length ?? lengths[0]?.length
  if (!length) {
    return null
  }
  return { shade, length }
}

export function findRetailVariant(product: ResolvedRetailProduct, shade: string, length: string): ResolvedRetailVariant | null {
  return product.variants.find(variant => variant.shade === shade && variant.length === length) ?? null
}
