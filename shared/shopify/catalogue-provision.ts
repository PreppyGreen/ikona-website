import { createHash } from 'node:crypto'
import { SHOPIFY_API_VERSION } from './version.ts'

export const DEVELOPMENT_STORE_DOMAIN = 'ikona-development.myshopify.com'
export const COLOUR_OPTION = 'Colour'
export const LENGTH_OPTION = 'Length'

export const CATALOGUE_WRITE_SCOPES = [
  'write_products',
  'read_metaobject_definitions',
  'write_metaobject_definitions',
  'read_metaobjects',
  'write_metaobjects',
] as const

export const LOCATION_SCOPES = ['read_locations'] as const
export const INVENTORY_WRITE_SCOPES = ['write_inventory', 'read_locations'] as const
export const PUBLICATION_SCOPES = ['read_publications', 'write_publications'] as const

const PRICE = /^\d+\.\d{2}$/
const SHADE_CODE = /^\d{3}$/
const SHADE_OPTION = /^(?:shade|colour|color)$/i

export class CatalogueConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CatalogueConfigError'
  }
}

export class CatalogueStoreError extends Error {
  constructor() {
    super('Refusing to call Shopify because the store domain is not the IKONA development store.')
    this.name = 'CatalogueStoreError'
  }
}

export function assertDevelopmentStore(domain: string | null): asserts domain is typeof DEVELOPMENT_STORE_DOMAIN {
  if (domain !== DEVELOPMENT_STORE_DOMAIN) {
    throw new CatalogueStoreError()
  }
}

export interface ShadeRecord {
  code: string
  name: string
  handle: string
  displayOrder: number
}

export interface CatalogueProductConfig {
  title: string
  handle: string
  code: string
  hairWeightGrams: number
  applicationMethod: string
  prices: Record<string, string>
  shadesByLength: Record<string, string[]>
}

export interface CatalogueCollectionConfig {
  title: string
  handle: string
  productHandles: string[]
}

export interface CatalogueConfig {
  vendor: string
  productType: string
  lengths: string[]
  products: CatalogueProductConfig[]
  collections: CatalogueCollectionConfig[]
  definitionName: string
  definitionType: string
  shades: ShadeRecord[]
}

export interface DesiredVariant {
  productHandle: string
  productTitle: string
  productCode: string
  sku: string
  shadeCode: string
  shadeName: string
  shadeHandle: string
  lengthLabel: string
  lengthInches: number
  price: string
  hairWeightGrams: number
  applicationMethod: string
}

export interface ShopVariant {
  id: string
  sku: string | null
  selectedOptions: { name: string, value: string }[]
  price: string
  inventoryPolicy: string
  tracked: boolean
  inventoryQuantity: number
  metafields: { namespace: string, key: string, value: string }[]
}

export interface ShopProduct {
  id: string
  handle: string
  title: string
  description: string
  options: { id: string, name: string, values: string[] }[]
  variants: ShopVariant[]
  variantsTruncated: boolean
  mediaCount: number
  metafields: { namespace: string, key: string, value: string }[]
}

export interface ShopCollection {
  id: string
  handle: string
  title: string
  productHandles: string[]
}

export interface ShopDefinition {
  ownerType: 'PRODUCT' | 'PRODUCTVARIANT'
  namespace: string
  key: string
  type: string
  storefront: string | null
}

export interface ShopLocation {
  id: string
  name: string
}

export interface ShopPublication {
  id: string
  name: string
}

export const HEADLESS_PUBLICATION_LABEL = 'ikona development headless'

export function isIkonaDevelopmentHeadless(title: string): boolean {
  return title.toLowerCase().includes(HEADLESS_PUBLICATION_LABEL)
}

export interface CatalogueSnapshot {
  scopes: string[]
  products: ShopProduct[]
  collections: ShopCollection[]
  definitions: ShopDefinition[] | null
  metaobjectDefinitionPresent: boolean | null
  metaobjects: { handle: string, code: string | null, hasSwatch: boolean }[] | null
  locations: ShopLocation[] | null
  publications: ShopPublication[] | null
  publishedHeadlessProducts: string[] | null
  publishedHeadlessCollections: string[] | null
  inventoryLevels: { sku: string, location: string, quantity: number }[] | null
}

export interface InventoryRow {
  sku: string
  location: string
  quantity: number
}

export interface InventoryWrite {
  sku: string
  location: string
  quantity: number
  compareQuantity: number
}

export type CatalogueOperation =
  | { action: 'rename-option', productHandle: string, from: string, to: typeof COLOUR_OPTION }
  | { action: 'add-option-values', productHandle: string, optionName: string, values: string[] }
  | { action: 'create-product', productHandle: string, variantSkus: string[] }
  | { action: 'create-variants', productHandle: string, skus: string[] }
  | { action: 'assign-sku', productHandle: string, shade: string, length: string, sku: string }
  | { action: 'set-product-metafield', productHandle: string, key: string, type: string, value: string }
  | { action: 'ensure-metafield-definition', ownerType: 'PRODUCT' | 'PRODUCTVARIANT', key: string, type: string, name: string, storefront: 'PUBLIC_READ' | 'NONE' }
  | { action: 'ensure-metaobject-definition' }
  | { action: 'ensure-shade', handle: string, code: string, name: string, displayOrder: number }
  | { action: 'set-variant-metafields', sku: string, shadeHandle: string, lengthInches: number }
  | { action: 'create-collection', handle: string, title: string }
  | { action: 'add-to-collection', collectionHandle: string, productHandles: string[] }
  | { action: 'publish', publicationId: string, productHandles: string[], collectionHandles: string[] }

export interface CatalogueResourceCount {
  actual: number | null
  desired: number
}

export interface CatalogueResourceCounts {
  products: CatalogueResourceCount
  variants: CatalogueResourceCount
  shades: CatalogueResourceCount
  metafieldDefinitions: CatalogueResourceCount
  collections: CatalogueResourceCount
}

export interface CataloguePlan {
  storeDomain: typeof DEVELOPMENT_STORE_DOMAIN
  apiVersion: typeof SHOPIFY_API_VERSION
  desiredVariantCount: number
  resources: CatalogueResourceCounts
  noChangesRequired: boolean
  operations: CatalogueOperation[]
  conflicts: string[]
  preserved: string[]
  contentGaps: string[]
  missingScopes: string[]
  inventoryWrites: InventoryWrite[]
  publish: { requested: boolean, blockedReason: string | null }
  hash: string
}

interface DefinitionSpec {
  ownerType: 'PRODUCT' | 'PRODUCTVARIANT'
  key: string
  type: string
  name: string
  storefront: 'PUBLIC_READ' | 'NONE'
}

const PRODUCT_DEFINITIONS: DefinitionSpec[] = [
  { ownerType: 'PRODUCT', key: 'hair_weight', type: 'weight', name: 'Hair weight', storefront: 'PUBLIC_READ' },
  { ownerType: 'PRODUCT', key: 'application_method', type: 'single_line_text_field', name: 'Application method', storefront: 'PUBLIC_READ' },
  { ownerType: 'PRODUCT', key: 'hair_type', type: 'single_line_text_field', name: 'Hair type', storefront: 'PUBLIC_READ' },
  { ownerType: 'PRODUCT', key: 'hair_quality', type: 'rich_text_field', name: 'Hair quality', storefront: 'PUBLIC_READ' },
  { ownerType: 'PRODUCT', key: 'benefits', type: 'list.single_line_text_field', name: 'Benefits', storefront: 'PUBLIC_READ' },
  { ownerType: 'PRODUCT', key: 'specifications', type: 'rich_text_field', name: 'Specifications', storefront: 'PUBLIC_READ' },
  { ownerType: 'PRODUCT', key: 'aftercare', type: 'rich_text_field', name: 'Aftercare', storefront: 'PUBLIC_READ' },
  { ownerType: 'PRODUCT', key: 'application_guidance', type: 'rich_text_field', name: 'Application guidance', storefront: 'PUBLIC_READ' },
  { ownerType: 'PRODUCT', key: 'pieces_per_pack', type: 'number_integer', name: 'Pieces per pack', storefront: 'PUBLIC_READ' },
  { ownerType: 'PRODUCT', key: 'professional_fitting', type: 'boolean', name: 'Professional fitting', storefront: 'PUBLIC_READ' },
]

const VARIANT_DEFINITIONS: DefinitionSpec[] = [
  { ownerType: 'PRODUCTVARIANT', key: 'shade', type: 'metaobject_reference', name: 'Shade', storefront: 'PUBLIC_READ' },
  { ownerType: 'PRODUCTVARIANT', key: 'length_inches', type: 'number_integer', name: 'Length inches', storefront: 'PUBLIC_READ' },
  { ownerType: 'PRODUCTVARIANT', key: 'supplier_code', type: 'single_line_text_field', name: 'Supplier code', storefront: 'NONE' },
]

const UNCONFIRMED_FIELDS = [
  'custom.hair_type',
  'custom.hair_quality',
  'custom.benefits',
  'custom.specifications',
  'custom.aftercare',
  'custom.application_guidance',
  'custom.pieces_per_pack',
  'custom.professional_fitting',
  'custom.supplier_code',
]

export function parseCatalogueArgs(argv: string[]): { command: 'plan' | 'apply', confirm: boolean, publish: boolean, inventoryPath: string | null } {
  const command = argv[0]
  if (command !== 'plan' && command !== 'apply') {
    throw new CatalogueConfigError('Use plan or apply.')
  }
  const inventoryIndex = argv.indexOf('--inventory')
  const inventoryPath = inventoryIndex >= 0 ? argv[inventoryIndex + 1] ?? null : null
  if (inventoryIndex >= 0 && (!inventoryPath || inventoryPath.startsWith('--'))) {
    throw new CatalogueConfigError('Inventory updates need a CSV path.')
  }
  return {
    command,
    confirm: argv.includes('--confirm'),
    publish: argv.includes('--publish'),
    inventoryPath,
  }
}

export function variantSku(productCode: string, lengthInches: number, shadeCode: string): string {
  return `IK-${productCode}-${lengthInches}-${shadeCode}`
}

export function hairWeightValue(grams: number): string {
  return JSON.stringify({ value: grams, unit: 'GRAMS' })
}

export function lengthInchesFromLabel(label: string): number {
  const match = /^(\d+)"$/.exec(label)
  if (!match) {
    throw new CatalogueConfigError(`Length ${label} is not a whole number of inches.`)
  }
  return Number(match[1])
}

function record(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new CatalogueConfigError(`${label} must be an object.`)
  }
  return value as Record<string, unknown>
}

function text(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new CatalogueConfigError(`${label} must be a non-empty string.`)
  }
  return value.trim()
}

function stringList(value: unknown, label: string): string[] {
  if (!Array.isArray(value) || value.some(item => typeof item !== 'string' || item.trim() === '')) {
    throw new CatalogueConfigError(`${label} must be a list of strings.`)
  }
  return value.map(item => item.trim())
}

export function readCatalogueConfig(productsFile: unknown, shadesFile: unknown): CatalogueConfig {
  const products = record(productsFile, 'Products configuration')
  const shades = record(shadesFile, 'Shades configuration')
  const lengths = stringList(products.lengths, 'Lengths')
  const lengthKeys = lengths.map(length => String(lengthInchesFromLabel(length)))
  const shadeRecords = readShades(shades.shades)
  const shadeCodes = new Set(shadeRecords.map(shade => shade.code))
  const catalogueProducts = readProducts(products.products, lengthKeys, shadeCodes)
  const handles = new Set(catalogueProducts.map(product => product.handle))
  return {
    vendor: text(products.vendor, 'Vendor'),
    productType: text(products.productType, 'Product type'),
    lengths,
    products: catalogueProducts,
    collections: readCollections(products.collections, handles),
    definitionName: text(shades.definitionName, 'Shade definition name'),
    definitionType: text(shades.definitionType, 'Shade definition type'),
    shades: shadeRecords,
  }
}

function readShades(value: unknown): ShadeRecord[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new CatalogueConfigError('At least one shade is required.')
  }
  const shades = value.map((item, index) => {
    const shade = record(item, `Shade ${index + 1}`)
    const code = shade.code
    if (typeof code !== 'string' || !SHADE_CODE.test(code)) {
      throw new CatalogueConfigError('Shade codes must be three-character strings so leading zeros are preserved.')
    }
    const displayOrder = shade.displayOrder
    if (typeof displayOrder !== 'number' || !Number.isInteger(displayOrder)) {
      throw new CatalogueConfigError(`Shade ${code} needs an integer display order.`)
    }
    return {
      code,
      name: text(shade.name, `Shade ${code} name`),
      handle: text(shade.handle, `Shade ${code} handle`),
      displayOrder,
    }
  })
  const codes = new Set<string>()
  const handles = new Set<string>()
  for (const shade of shades) {
    if (codes.has(shade.code) || handles.has(shade.handle)) {
      throw new CatalogueConfigError(`Shade ${shade.code} is duplicated.`)
    }
    codes.add(shade.code)
    handles.add(shade.handle)
  }
  return shades
}

function readProducts(value: unknown, lengthKeys: string[], shadeCodes: Set<string>): CatalogueProductConfig[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new CatalogueConfigError('At least one product is required.')
  }
  return value.map((item, index) => {
    const product = record(item, `Product ${index + 1}`)
    const prices = record(product.prices, 'Prices')
    const availability = record(product.shadesByLength, 'Shade availability')
    const priceMap: Record<string, string> = {}
    const shadeMap: Record<string, string[]> = {}
    for (const length of lengthKeys) {
      const price = prices[length]
      if (typeof price !== 'string' || !PRICE.test(price)) {
        throw new CatalogueConfigError(`Product ${String(product.handle ?? index + 1)} needs a GBP price with two decimals for ${length} inches.`)
      }
      priceMap[length] = price
      const codes = availability[length]
      if (!Array.isArray(codes) || codes.some(code => typeof code !== 'string' || !shadeCodes.has(code))) {
        throw new CatalogueConfigError(`Shade availability for ${length} inches must use configured shade codes.`)
      }
      shadeMap[length] = codes
    }
    const hairWeightGrams = product.hairWeightGrams
    if (typeof hairWeightGrams !== 'number' || !Number.isInteger(hairWeightGrams) || hairWeightGrams <= 0) {
      throw new CatalogueConfigError('Hair weight must be a positive whole number of grams.')
    }
    return {
      title: text(product.title, 'Product title'),
      handle: text(product.handle, 'Product handle'),
      code: text(product.code, 'Product code'),
      hairWeightGrams,
      applicationMethod: text(product.applicationMethod, 'Application method'),
      prices: priceMap,
      shadesByLength: shadeMap,
    }
  })
}

function readCollections(value: unknown, productHandles: Set<string>): CatalogueCollectionConfig[] {
  if (!Array.isArray(value)) {
    throw new CatalogueConfigError('Collections must be a list.')
  }
  return value.map((item, index) => {
    const collection = record(item, `Collection ${index + 1}`)
    const handles = stringList(collection.productHandles, 'Collection products')
    if (handles.some(handle => !productHandles.has(handle))) {
      throw new CatalogueConfigError(`Collection ${String(collection.handle ?? index + 1)} names a product that is not configured.`)
    }
    return {
      title: text(collection.title, 'Collection title'),
      handle: text(collection.handle, 'Collection handle'),
      productHandles: handles,
    }
  })
}

export function buildDesiredCatalogue(config: CatalogueConfig): DesiredVariant[] {
  const shades = new Map(config.shades.map(shade => [shade.code, shade]))
  const variants = config.products.flatMap(product => config.lengths.flatMap((label) => {
    const inches = lengthInchesFromLabel(label)
    const key = String(inches)
    return (product.shadesByLength[key] ?? []).map((code) => {
      const shade = shades.get(code)
      if (!shade) {
        throw new CatalogueConfigError(`Shade ${code} is not configured.`)
      }
      return {
        productHandle: product.handle,
        productTitle: product.title,
        productCode: product.code,
        sku: variantSku(product.code, inches, shade.code),
        shadeCode: shade.code,
        shadeName: shade.name,
        shadeHandle: shade.handle,
        lengthLabel: label,
        lengthInches: inches,
        price: product.prices[key] ?? '',
        hairWeightGrams: product.hairWeightGrams,
        applicationMethod: product.applicationMethod,
      }
    })
  }))
  const skus = new Set<string>()
  for (const variant of variants) {
    if (skus.has(variant.sku)) {
      throw new CatalogueConfigError(`SKU ${variant.sku} is used more than once.`)
    }
    skus.add(variant.sku)
  }
  return variants
}

export function parseInventoryCsv(text: string): InventoryRow[] {
  const rows: InventoryRow[] = []
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (trimmed === '' || trimmed.startsWith('#') || trimmed.toLowerCase() === 'sku,location,quantity') {
      continue
    }
    const [sku, location, quantity] = trimmed.split(',').map(part => part.trim())
    if (!sku || !location || !/^\d+$/.test(quantity ?? '')) {
      throw new CatalogueConfigError('Inventory rows need a SKU, location, and whole-number quantity.')
    }
    rows.push({ sku, location, quantity: Number(quantity) })
  }
  return rows
}

function optionValue(options: { name: string, value: string }[], pattern: RegExp): string | null {
  return options.find(option => pattern.test(option.name))?.value ?? null
}

function weightGrams(value: string | undefined): number | null {
  if (!value) {
    return null
  }
  try {
    const parsed = JSON.parse(value) as { value?: unknown, unit?: unknown }
    if (parsed.unit === 'GRAMS' && typeof parsed.value === 'number') {
      return parsed.value
    }
  }
  catch {
    return null
  }
  return null
}

export function buildCataloguePlan(input: {
  domain: string | null
  config: CatalogueConfig
  snapshot: CatalogueSnapshot
  inventory: InventoryRow[] | null
  publish: boolean
}): CataloguePlan {
  assertDevelopmentStore(input.domain)
  const desired = buildDesiredCatalogue(input.config)
  const operations: CatalogueOperation[] = []
  const conflicts: string[] = []
  const preserved: string[] = []
  const contentGaps: string[] = [
    `Unconfirmed fields are left empty: ${UNCONFIRMED_FIELDS.join(', ')}.`,
    shadeContentGap(input.snapshot),
    'Development stock is not launch inventory. A normal plan does not write quantities.',
  ]
  const missingScopes = missingCatalogueScopes(input.snapshot.scopes)
  const productsByHandle = new Map(input.snapshot.products.map(product => [product.handle, product]))
  const desiredByProduct = new Map<string, DesiredVariant[]>()
  for (const variant of desired) {
    const list = desiredByProduct.get(variant.productHandle) ?? []
    list.push(variant)
    desiredByProduct.set(variant.productHandle, list)
  }

  if (input.snapshot.definitions === null) {
    missingScopes.push('read_products')
  }
  else {
    planDefinitions(input.snapshot.definitions, operations, conflicts)
  }
  planShades(input.config, input.snapshot, operations, missingScopes)
  for (const product of input.config.products) {
    planProduct(product, desiredByProduct.get(product.handle) ?? [], productsByHandle.get(product.handle), operations, conflicts, preserved, contentGaps)
  }
  planCollections(input.config, input.snapshot.collections, operations, preserved)
  const inventoryWrites = planInventory(input.inventory, input.snapshot, desired, conflicts, missingScopes)
  const publish = planPublishing(input.publish, input.config, input.snapshot, operations, conflicts, missingScopes)
  operations.sort((left, right) => operationRank(left.action) - operationRank(right.action))
  for (const product of input.snapshot.products) {
    if (!desiredByProduct.has(product.handle)) {
      preserved.push(`Product ${product.handle} is not managed and will be left unchanged.`)
    }
  }

  const uniqueMissingScopes = [...new Set(missingScopes)].sort()
  const resources = catalogueResourceCounts(input.config, input.snapshot, desired)
  const plan: CataloguePlan = {
    storeDomain: DEVELOPMENT_STORE_DOMAIN,
    apiVersion: SHOPIFY_API_VERSION,
    desiredVariantCount: desired.length,
    resources,
    noChangesRequired: operations.length === 0 && conflicts.length === 0 && uniqueMissingScopes.length === 0 && inventoryWrites.length === 0 && publish.blockedReason === null,
    operations,
    conflicts,
    preserved,
    contentGaps,
    missingScopes: uniqueMissingScopes,
    inventoryWrites,
    publish,
    hash: '',
  }
  plan.hash = cataloguePlanHash(plan)
  return plan
}

function catalogueResourceCounts(config: CatalogueConfig, snapshot: CatalogueSnapshot, desired: DesiredVariant[]): CatalogueResourceCounts {
  const productsByHandle = new Map(snapshot.products.map(product => [product.handle, product]))
  let variants = 0
  for (const variant of desired) {
    const product = productsByHandle.get(variant.productHandle)
    if (!product || product.variantsTruncated) {
      continue
    }
    const found = product.variants.some(item => item.sku === variant.sku)
      || product.variants.some(item => optionValue(item.selectedOptions, SHADE_OPTION) === variant.shadeName && optionValue(item.selectedOptions, /^length$/i) === variant.lengthLabel)
    if (found) {
      variants += 1
    }
  }
  return {
    products: { actual: config.products.filter(product => productsByHandle.has(product.handle)).length, desired: config.products.length },
    variants: { actual: variants, desired: desired.length },
    shades: {
      actual: snapshot.metaobjects === null ? null : config.shades.filter(shade => snapshot.metaobjects?.some(item => item.handle === shade.handle)).length,
      desired: config.shades.length,
    },
    metafieldDefinitions: {
      actual: snapshot.definitions === null
        ? null
        : [...PRODUCT_DEFINITIONS, ...VARIANT_DEFINITIONS].filter(spec => snapshot.definitions?.some(definition => definition.ownerType === spec.ownerType && definition.namespace === 'custom' && definition.key === spec.key)).length,
      desired: PRODUCT_DEFINITIONS.length + VARIANT_DEFINITIONS.length,
    },
    collections: {
      actual: config.collections.filter(collection => snapshot.collections.some(item => item.handle === collection.handle)).length,
      desired: config.collections.length,
    },
  }
}

function missingCatalogueScopes(granted: string[]): string[] {
  return [...CATALOGUE_WRITE_SCOPES, ...LOCATION_SCOPES]
    .filter(scope => !granted.includes(scope))
}

function planDefinitions(definitions: ShopDefinition[], operations: CatalogueOperation[], conflicts: string[]): void {
  for (const spec of [...PRODUCT_DEFINITIONS, ...VARIANT_DEFINITIONS]) {
    const existing = definitions.find(definition => definition.ownerType === spec.ownerType && definition.namespace === 'custom' && definition.key === spec.key)
    if (!existing) {
      operations.push({ action: 'ensure-metafield-definition', ownerType: spec.ownerType, key: spec.key, type: spec.type, name: spec.name, storefront: spec.storefront })
      continue
    }
    if (existing.type !== spec.type) {
      conflicts.push(`custom.${spec.key} is ${existing.type} and the catalogue expects ${spec.type}. It will not be changed.`)
      continue
    }
    if (spec.storefront === 'PUBLIC_READ' && existing.storefront !== 'PUBLIC_READ') {
      operations.push({ action: 'ensure-metafield-definition', ownerType: spec.ownerType, key: spec.key, type: spec.type, name: spec.name, storefront: spec.storefront })
    }
  }
}

export function shadeContentGap(snapshot: CatalogueSnapshot): string {
  const outstanding = 'They are provisional development assets. Commercial shade photography, colour family, undertone, hex, and description remain outstanding.'
  const assigned = snapshot.metaobjects?.filter(shade => shade.hasSwatch).length ?? 0
  if (snapshot.metaobjects && assigned === 6) {
    return `All six shade swatch images are assigned. ${outstanding}`
  }
  return `Shade swatch images are not all assigned. ${outstanding}`
}

function planShades(config: CatalogueConfig, snapshot: CatalogueSnapshot, operations: CatalogueOperation[], missingScopes: string[]): void {
  if (snapshot.metaobjectDefinitionPresent === null || snapshot.metaobjects === null) {
    missingScopes.push('read_metaobjects', 'read_metaobject_definitions')
    return
  }
  if (!snapshot.metaobjectDefinitionPresent) {
    operations.push({ action: 'ensure-metaobject-definition' })
  }
  const existing = new Set(snapshot.metaobjects.map(shade => shade.handle))
  for (const shade of config.shades) {
    if (!existing.has(shade.handle)) {
      operations.push({ action: 'ensure-shade', handle: shade.handle, code: shade.code, name: shade.name, displayOrder: shade.displayOrder })
    }
  }
}

function planProduct(
  product: CatalogueProductConfig,
  desired: DesiredVariant[],
  existing: ShopProduct | undefined,
  operations: CatalogueOperation[],
  conflicts: string[],
  preserved: string[],
  contentGaps: string[],
): void {
  if (!existing) {
    operations.push({ action: 'create-product', productHandle: product.handle, variantSkus: desired.map(variant => variant.sku) })
    planProductMetafields(product, undefined, operations)
    for (const variant of desired) {
      operations.push({ action: 'set-variant-metafields', sku: variant.sku, shadeHandle: variant.shadeHandle, lengthInches: variant.lengthInches })
    }
    contentGaps.push(`${product.handle} has no photography. None will be uploaded.`)
    return
  }
  if (existing.variantsTruncated) {
    conflicts.push(`${product.handle} has more variants than were read. No variant changes are proposed.`)
    return
  }
  if (existing.mediaCount === 0) {
    contentGaps.push(`${product.handle} has no photography. Existing media will not be replaced.`)
  }
  if (existing.description.trim() === '') {
    contentGaps.push(`${product.handle} has no description. It will be left empty.`)
  }
  const shadeOption = existing.options.find(option => SHADE_OPTION.test(option.name))
  const lengthOption = existing.options.find(option => option.name.toLowerCase() === 'length')
  if (!shadeOption || !lengthOption) {
    conflicts.push(`${product.handle} does not have shade and length options. It will not be rebuilt.`)
    return
  }
  if (shadeOption.name !== COLOUR_OPTION) {
    operations.push({ action: 'rename-option', productHandle: product.handle, from: shadeOption.name, to: COLOUR_OPTION })
  }
  const shadeNames = [...new Set(desired.map(variant => variant.shadeName))]
  const missingShades = shadeNames.filter(name => !shadeOption.values.includes(name))
  if (missingShades.length > 0) {
    operations.push({ action: 'add-option-values', productHandle: product.handle, optionName: COLOUR_OPTION, values: missingShades })
  }
  const missingLengths = [...new Set(desired.map(variant => variant.lengthLabel))].filter(label => !lengthOption.values.includes(label))
  if (missingLengths.length > 0) {
    operations.push({ action: 'add-option-values', productHandle: product.handle, optionName: LENGTH_OPTION, values: missingLengths })
  }
  const matched = new Set<string>()
  const creates: string[] = []
  for (const variant of desired) {
    const bySku = existing.variants.find(item => item.sku === variant.sku)
    const byOptions = existing.variants.find(item => optionValue(item.selectedOptions, SHADE_OPTION) === variant.shadeName && optionValue(item.selectedOptions, /^length$/i) === variant.lengthLabel)
    const found = bySku ?? byOptions
    if (bySku && byOptions && bySku.id !== byOptions.id) {
      conflicts.push(`${variant.sku} matches a different variant from ${variant.shadeName} / ${variant.lengthLabel}. Neither will be changed.`)
      continue
    }
    if (found && found.sku && found.sku !== variant.sku) {
      conflicts.push(`${variant.shadeName} / ${variant.lengthLabel} already uses SKU ${found.sku}. It will not be replaced.`)
      matched.add(found.id)
      continue
    }
    if (!found) {
      creates.push(variant.sku)
    }
    else {
      matched.add(found.id)
      if (found.price !== variant.price) {
        conflicts.push(`${product.handle} ${variant.shadeName} / ${variant.lengthLabel} is ${found.price} GBP and the catalogue expects ${variant.price}. The price will not be changed.`)
      }
      if (!found.sku) {
        operations.push({ action: 'assign-sku', productHandle: product.handle, shade: variant.shadeName, length: variant.lengthLabel, sku: variant.sku })
      }
      const shadeField = found.metafields.find(field => field.namespace === 'custom' && field.key === 'shade')?.value
      const lengthField = found.metafields.find(field => field.namespace === 'custom' && field.key === 'length_inches')?.value
      if (shadeField && lengthField === String(variant.lengthInches)) {
        matched.add(found.id)
        if (found.inventoryQuantity > 0) {
          preserved.push(`${variant.sku} has existing stock and the quantity will not be changed.`)
        }
        continue
      }
      if (found.inventoryQuantity > 0) {
        preserved.push(`${variant.sku} has existing stock and the quantity will not be changed.`)
      }
    }
    operations.push({ action: 'set-variant-metafields', sku: variant.sku, shadeHandle: variant.shadeHandle, lengthInches: variant.lengthInches })
  }
  if (creates.length > 0) {
    operations.push({ action: 'create-variants', productHandle: product.handle, skus: creates })
  }
  for (const variant of existing.variants) {
    if (!matched.has(variant.id)) {
      preserved.push(`Variant ${variant.sku ?? variant.id} on ${product.handle} is not managed and will be left unchanged.`)
    }
  }
  planProductMetafields(product, existing, operations)
}

function planProductMetafields(product: CatalogueProductConfig, existing: ShopProduct | undefined, operations: CatalogueOperation[]): void {
  const fields = existing?.metafields ?? []
  const weight = hairWeightValue(product.hairWeightGrams)
  const currentWeight = fields.find(field => field.namespace === 'custom' && field.key === 'hair_weight')?.value
  if (weightGrams(currentWeight) !== product.hairWeightGrams) {
    operations.push({ action: 'set-product-metafield', productHandle: product.handle, key: 'hair_weight', type: 'weight', value: weight })
  }
  const method = fields.find(field => field.namespace === 'custom' && field.key === 'application_method')?.value
  if (method !== product.applicationMethod) {
    operations.push({ action: 'set-product-metafield', productHandle: product.handle, key: 'application_method', type: 'single_line_text_field', value: product.applicationMethod })
  }
}

function planCollections(config: CatalogueConfig, collections: ShopCollection[], operations: CatalogueOperation[], preserved: string[]): void {
  const managed = new Set(config.collections.map(collection => collection.handle))
  for (const collection of config.collections) {
    const existing = collections.find(item => item.handle === collection.handle)
    if (!existing) {
      operations.push({ action: 'create-collection', handle: collection.handle, title: collection.title })
      operations.push({ action: 'add-to-collection', collectionHandle: collection.handle, productHandles: collection.productHandles })
      continue
    }
    const missing = collection.productHandles.filter(handle => !existing.productHandles.includes(handle))
    if (missing.length > 0) {
      operations.push({ action: 'add-to-collection', collectionHandle: collection.handle, productHandles: missing })
    }
    const extra = existing.productHandles.filter(handle => !collection.productHandles.includes(handle))
    if (extra.length > 0) {
      preserved.push(`Collection ${collection.handle} also contains ${extra.join(', ')}. Those products will be left in place.`)
    }
  }
  for (const collection of collections) {
    if (!managed.has(collection.handle)) {
      preserved.push(`Collection ${collection.handle} is not managed and will be left unchanged.`)
    }
  }
}

const OPERATION_ORDER: CatalogueOperation['action'][] = [
  'ensure-metaobject-definition',
  'ensure-shade',
  'ensure-metafield-definition',
  'rename-option',
  'add-option-values',
  'create-product',
  'create-variants',
  'assign-sku',
  'set-product-metafield',
  'set-variant-metafields',
  'create-collection',
  'add-to-collection',
  'publish',
]

function operationRank(action: CatalogueOperation['action']): number {
  return OPERATION_ORDER.indexOf(action)
}

function planInventory(
  rows: InventoryRow[] | null,
  snapshot: CatalogueSnapshot,
  desired: DesiredVariant[],
  conflicts: string[],
  missingScopes: string[],
): InventoryWrite[] {
  if (!rows || rows.length === 0) {
    return []
  }
  for (const scope of INVENTORY_WRITE_SCOPES) {
    if (!snapshot.scopes.includes(scope)) {
      missingScopes.push(scope)
    }
  }
  if (snapshot.locations === null || snapshot.inventoryLevels === null) {
    conflicts.push('Inventory locations or current quantities could not be read. No quantities will be written.')
    return []
  }
  const writes: InventoryWrite[] = []
  for (const row of rows) {
    if (!desired.some(variant => variant.sku === row.sku)) {
      conflicts.push(`Inventory SKU ${row.sku} is not part of the catalogue. It will not be written.`)
      continue
    }
    const locations = snapshot.locations.filter(location => location.name === row.location)
    const level = snapshot.inventoryLevels.find(item => item.sku === row.sku && item.location === row.location)
    if (locations.length !== 1 || !level) {
      conflicts.push(`Inventory for ${row.sku} at ${row.location} was not written because the location quantity could not be compared.`)
      continue
    }
    writes.push({ sku: row.sku, location: row.location, quantity: row.quantity, compareQuantity: level.quantity })
  }
  return writes
}

function planPublishing(
  requested: boolean,
  config: CatalogueConfig,
  snapshot: CatalogueSnapshot,
  operations: CatalogueOperation[],
  conflicts: string[],
  missingScopes: string[],
): CataloguePlan['publish'] {
  if (!requested) {
    return { requested: false, blockedReason: null }
  }
  for (const scope of PUBLICATION_SCOPES) {
    if (!snapshot.scopes.includes(scope)) {
      missingScopes.push(scope)
    }
  }
  if (snapshot.publications === null) {
    return { requested: true, blockedReason: 'Headless publication could not be read. Nothing will be published.' }
  }
  const matches = snapshot.publications.filter(publication => isIkonaDevelopmentHeadless(publication.name))
  if (matches.length !== 1) {
    conflicts.push('Ikona Development Headless was not found exactly once. Nothing will be published to another channel.')
    return { requested: true, blockedReason: 'Ikona Development Headless was not identified.' }
  }
  const publication = matches[0]
  if (!publication) {
    return { requested: true, blockedReason: 'Ikona Development Headless was not identified.' }
  }
  const publishedProducts = new Set(snapshot.publishedHeadlessProducts ?? [])
  const publishedCollections = new Set(snapshot.publishedHeadlessCollections ?? [])
  const productsKnown = snapshot.publishedHeadlessProducts !== null
  const collectionsKnown = snapshot.publishedHeadlessCollections !== null
  const productHandles = config.products.map(product => product.handle).filter(handle => !productsKnown || !publishedProducts.has(handle))
  const collectionHandles = config.collections.map(collection => collection.handle).filter(handle => !collectionsKnown || !publishedCollections.has(handle))
  if (productHandles.length > 0 || collectionHandles.length > 0) {
    operations.push({ action: 'publish', publicationId: publication.id, productHandles, collectionHandles })
  }
  return { requested: true, blockedReason: null }
}

export function cataloguePlanHash(plan: CataloguePlan): string {
  const { hash: _hash, ...content } = plan
  return createHash('sha256').update(JSON.stringify(content)).digest('hex')
}

export function usesProductSet(operation: CatalogueOperation): boolean {
  return operation.action === 'create-product'
}
