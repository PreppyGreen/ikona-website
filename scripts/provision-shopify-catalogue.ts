import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { adminGraphql } from '../shared/shopify/admin-token.ts'
import {
  buildCataloguePlan,
  buildDesiredCatalogue,
  type CatalogueOperation,
  type CataloguePlan,
  type CatalogueSnapshot,
  isIkonaDevelopmentHeadless,
  parseCatalogueArgs,
  parseInventoryCsv,
  readCatalogueConfig,
  type ShopCollection,
  type ShopDefinition,
  type ShopProduct,
} from '../shared/shopify/catalogue-provision.ts'
import { normaliseStoreDomain } from '../shared/shopify/config.ts'
import { ShopifyRequestError } from '../shared/shopify/errors.ts'
import { sanitiseShopifyText } from '../shared/shopify/sanitize.ts'

const root = resolve(import.meta.dirname, '..')
const planPath = resolve(root, '.catalogue/plan.json')
const secrets: string[] = []

function fail(message: string): never {
  process.stderr.write(`${sanitiseShopifyText(message, secrets)}\n`)
  process.exit(2)
}

const args = (() => {
  try {
    return parseCatalogueArgs(process.argv.slice(2))
  }
  catch (error) {
    fail(error instanceof Error ? error.message : 'Catalogue command was not recognised.')
  }
})()

if (args.command === 'apply' && !args.confirm) {
  fail('Apply requires --confirm and an unchanged plan from shopify:catalogue:plan. No Shopify changes were made.')
}

const domain = normaliseStoreDomain(process.env.NUXT_SHOPIFY_STORE_DOMAIN)
const clientId = process.env.NUXT_SHOPIFY_ADMIN_CLIENT_ID?.trim() ?? ''
const clientSecret = process.env.NUXT_SHOPIFY_ADMIN_CLIENT_SECRET?.trim() ?? ''
secrets.push(clientId, clientSecret)
if (domain !== 'ikona-development.myshopify.com' || clientId === '' || clientSecret === '') {
  fail(domain === 'ikona-development.myshopify.com'
    ? 'Admin API client credentials are not available.'
    : 'Refusing to call Shopify because the store domain is not the IKONA development store.')
}

const config = readCatalogueConfig(
  JSON.parse(readFileSync(resolve(root, 'config/catalogue/products.json'), 'utf8')) as unknown,
  JSON.parse(readFileSync(resolve(root, 'config/catalogue/shades.json'), 'utf8')) as unknown,
)
const inventory = args.inventoryPath
  ? parseInventoryCsv(readFileSync(resolve(root, args.inventoryPath), 'utf8'))
  : null

type GraphqlData = Record<string, never> & {
  currentAppInstallation: { accessScopes: { handle: string }[] }
  products: ProductPage['products']
  collections: { nodes: { id: string, handle: string, title: string, publishedOnPublication?: boolean, products: { nodes: { handle: string }[] } }[] }
  metafieldDefinitions: { nodes: DefinitionNode[] }
  metaobjectDefinitionByType: { id: string } | null
  metaobjects: { nodes: { handle: string, fields: { key: string, value: string | null }[] }[] }
  locations: { nodes: { id: string, name: string }[] }
  publications: { nodes: { id: string, catalog: { title: string } | null }[] }
  metaobjectDefinitionCreate: { userErrors: { message: string }[] }
  metaobjectUpsert: { userErrors: { message: string }[] }
  metafieldDefinitionCreate: { userErrors: { message: string }[] }
  metafieldDefinitionUpdate: { userErrors: { message: string }[] }
  productByHandle: ProductRecord | null
  productOptionUpdate: { userErrors: { message: string }[] }
  productSet: { userErrors: { message: string }[] }
  productVariantsBulkCreate: { userErrors: { message: string }[] }
  productVariantsBulkUpdate: { userErrors: { message: string }[] }
  metafieldsSet: { userErrors: { message: string }[] }
  metaobjectByHandle: { id: string } | null
  productVariants: { nodes: { id: string, inventoryItem: { id: string } }[] }
  collectionCreate: { userErrors: { message: string }[] }
  collectionAddProducts: { userErrors: { message: string }[] }
  publishablePublish: { userErrors: { message: string }[] }
  inventorySetQuantities: { userErrors: { message: string }[] }
  collectionByHandle: { id: string } | null
  product: { publishedOnPublication?: boolean } | null
  collection: { publishedOnPublication?: boolean } | null
}

async function graphql(query: string, variables?: Record<string, unknown>): Promise<GraphqlData> {
  let attempt = 0
  while (true) {
    try {
      const result = await adminGraphql<GraphqlData>({
        storeDomain: domain!,
        clientId,
        clientSecret,
        query,
        variables,
      })
      return result.data
    }
    catch (error) {
      if (error instanceof ShopifyRequestError && error.codes.includes('THROTTLED') && attempt < 4) {
        attempt += 1
        await new Promise(resolveDelay => setTimeout(resolveDelay, 1000 * attempt))
        continue
      }
      throw error
    }
  }
}

function denied(error: unknown): boolean {
  return error instanceof ShopifyRequestError && (error.codes.includes('ACCESS_DENIED') || error.status === 401)
}

async function optional(query: string, variables?: Record<string, unknown>): Promise<GraphqlData | null> {
  try {
    return await graphql(query, variables)
  }
  catch (error) {
    if (denied(error)) {
      return null
    }
    throw error
  }
}

function userErrors(payload: { userErrors?: { message: string }[] }): void {
  const message = (payload.userErrors ?? []).map(error => error.message).filter(Boolean).join('; ')
  if (message) {
    throw new Error(sanitiseShopifyText(message, secrets))
  }
}

async function readSnapshot(): Promise<CatalogueSnapshot> {
  const scopeData = await graphql(`
    query { currentAppInstallation { accessScopes { handle } } }
  `)
  const products: ShopProduct[] = []
  let cursor: string | null = null
  do {
    const page: ProductPage = await graphql(`
      query Products($cursor: String) {
        products(first: 50, after: $cursor) {
          pageInfo { hasNextPage endCursor }
          nodes {
            id handle title description
            options { id name values }
            featuredMedia { id }
            metafields(first: 20) { nodes { namespace key value } }
            variants(first: 100) {
              pageInfo { hasNextPage }
              nodes {
                id sku price inventoryPolicy inventoryQuantity
                selectedOptions { name value }
                inventoryItem { tracked }
                metafields(first: 20) { nodes { namespace key value } }
              }
            }
          }
        }
      }
    `, { cursor })
    for (const product of page.products.nodes) {
      products.push({
        id: product.id,
        handle: product.handle,
        title: product.title,
        description: product.description,
        options: product.options,
        mediaCount: product.featuredMedia ? 1 : 0,
        variantsTruncated: product.variants.pageInfo.hasNextPage,
        metafields: product.metafields.nodes.filter(field => field?.value).map(field => ({
          namespace: field.namespace,
          key: field.key,
          value: field.value,
        })),
        variants: product.variants.nodes.map(variant => ({
          id: variant.id,
          sku: variant.sku,
          selectedOptions: variant.selectedOptions,
          price: variant.price,
          inventoryPolicy: variant.inventoryPolicy,
          tracked: variant.inventoryItem?.tracked ?? false,
          inventoryQuantity: variant.inventoryQuantity ?? 0,
          metafields: (variant.metafields?.nodes ?? []).filter(field => field?.value).map(field => ({
            namespace: field.namespace,
            key: field.key,
            value: field.value,
          })),
        })),
      })
    }
    cursor = page.products.pageInfo.hasNextPage ? page.products.pageInfo.endCursor : null
  } while (cursor)

  const collectionPage = await graphql(`
    query {
      collections(first: 50) {
        nodes { id handle title products(first: 50) { nodes { handle } } }
      }
    }
  `)
  const collections: ShopCollection[] = collectionPage.collections.nodes.map(collection => ({
    id: collection.id,
    handle: collection.handle,
    title: collection.title,
    productHandles: collection.products.nodes.map(product => product.handle),
  }))
  const definitions = await readDefinitions()
  const shadeData = await optional(`
    query {
      metaobjectDefinitionByType(type: "hair_shade") { id }
      metaobjects(type: "hair_shade", first: 50) {
        nodes { handle fields { key value } }
      }
    }
  `)
  const locationData = await optional(`
    query { locations(first: 20) { nodes { id name } } }
  `)
  const publicationData = await optional(`
    query { publications(first: 20) { nodes { id catalog { title } } } }
  `)
  const publications = publicationData
    ? publicationData.publications.nodes.map(publication => ({ id: publication.id, name: publication.catalog?.title ?? '' }))
    : null
  const headless = publications?.filter(publication => isIkonaDevelopmentHeadless(publication.name)) ?? []
  const membership = headless.length === 1
    ? await optional(`
      query Membership($id: ID!) {
        products(first: 30) { nodes { handle publishedOnPublication(publicationId: $id) } }
        collections(first: 30) { nodes { handle publishedOnPublication(publicationId: $id) } }
      }
    `, { id: headless[0]?.id })
    : null
  const publishedHeadlessProducts = membership
    ? membership.products.nodes.filter(product => product.publishedOnPublication).map(product => product.handle)
    : null
  const publishedHeadlessCollections = membership
    ? membership.collections.nodes.filter(collection => collection.publishedOnPublication).map(collection => collection.handle)
    : null
  return {
    scopes: scopeData.currentAppInstallation.accessScopes.map(scope => scope.handle),
    products,
    collections,
    definitions,
    metaobjectDefinitionPresent: shadeData ? shadeData.metaobjectDefinitionByType !== null : null,
    metaobjects: shadeData
      ? shadeData.metaobjects.nodes.map((shade) => {
          const fields = Object.fromEntries(shade.fields.map(field => [field.key, field.value]))
          return { handle: shade.handle, code: fields.code ?? null, hasSwatch: Boolean(fields.swatch_image) }
        })
      : null,
    locations: locationData?.locations.nodes ?? null,
    publications,
    publishedHeadlessProducts,
    publishedHeadlessCollections,
    inventoryLevels: null,
  }
}

async function readDefinitions(): Promise<ShopDefinition[] | null> {
  const productDefinitions = await optional(`
    query { metafieldDefinitions(first: 50, ownerType: PRODUCT) { nodes { namespace key type { name } access { storefront } } } }
  `)
  const variantDefinitions = await optional(`
    query { metafieldDefinitions(first: 50, ownerType: PRODUCTVARIANT) { nodes { namespace key type { name } access { storefront } } } }
  `)
  if (!productDefinitions || !variantDefinitions) {
    return null
  }
  return [
    ...productDefinitions.metafieldDefinitions.nodes.map(definition => toDefinition('PRODUCT', definition)),
    ...variantDefinitions.metafieldDefinitions.nodes.map(definition => toDefinition('PRODUCTVARIANT', definition)),
  ]
}

function toDefinition(ownerType: ShopDefinition['ownerType'], definition: DefinitionNode): ShopDefinition {
  return {
    ownerType,
    namespace: definition.namespace,
    key: definition.key,
    type: definition.type.name,
    storefront: definition.access.storefront,
  }
}

function summarise(plan: CataloguePlan): string {
  const counts: Record<string, number> = {}
  for (const operation of plan.operations) {
    counts[operation.action] = (counts[operation.action] ?? 0) + 1
  }
  return JSON.stringify({
    storeDomain: plan.storeDomain,
    apiVersion: plan.apiVersion,
    desiredVariantCount: plan.desiredVariantCount,
    resources: plan.resources,
    noChangesRequired: plan.noChangesRequired,
    operationCounts: counts,
    conflicts: plan.conflicts,
    preserved: plan.preserved,
    contentGaps: plan.contentGaps,
    missingScopes: plan.missingScopes,
    inventoryWrites: plan.inventoryWrites.length,
    publish: plan.publish,
    hash: plan.hash,
  }, null, 2)
}

function writePlan(plan: CataloguePlan): void {
  mkdirSync(resolve(root, '.catalogue'), { recursive: true })
  writeFileSync(planPath, `${JSON.stringify(plan, null, 2)}\n`, { mode: 0o600 })
}

async function applyPlan(plan: CataloguePlan): Promise<void> {
  if (plan.conflicts.length > 0) {
    fail('The plan has conflicts. No Shopify changes were made.')
  }
  if (plan.missingScopes.length > 0) {
    fail(`Apply is blocked until these scopes are granted: ${plan.missingScopes.join(', ')}. No Shopify changes were made.`)
  }
  const previous = JSON.parse(readFileSync(planPath, 'utf8')) as CataloguePlan
  if (previous.hash !== plan.hash) {
    fail('The approved plan no longer matches the development store. Run shopify:catalogue:plan again. No Shopify changes were made.')
  }
  for (const operation of plan.operations) {
    await execute(operation, plan)
    process.stdout.write(`${operation.action}\n`)
  }
  for (const write of plan.inventoryWrites) {
    await writeInventory(write)
    process.stdout.write('set-inventory\n')
  }
}

async function execute(operation: CatalogueOperation, plan: CataloguePlan): Promise<void> {
  switch (operation.action) {
    case 'ensure-metaobject-definition':
      await ensureShadeDefinition()
      return
    case 'ensure-shade':
      await upsertShade(operation)
      return
    case 'ensure-metafield-definition':
      await ensureMetafieldDefinition(operation)
      return
    case 'rename-option':
      await renameOption(operation.productHandle, operation.from)
      return
    case 'add-option-values':
      await addOptionValues(operation.productHandle, operation.optionName, operation.values)
      return
    case 'create-product':
      await createProduct(operation.productHandle)
      return
    case 'create-variants':
      await createVariants(operation.productHandle, operation.skus)
      return
    case 'assign-sku':
      await assignSku(operation)
      return
    case 'set-product-metafield':
      await setProductMetafield(operation)
      return
    case 'set-variant-metafields':
      await setVariantMetafields(operation)
      return
    case 'create-collection':
      await createCollection(operation.handle, operation.title)
      return
    case 'add-to-collection':
      await addToCollection(operation.collectionHandle, operation.productHandles)
      return
    case 'publish':
      await publishHeadless(plan)
      return
  }
}

async function ensureShadeDefinition(): Promise<void> {
  const existing = await graphql(`
    query { metaobjectDefinitionByType(type: "hair_shade") { id } }
  `)
  if (existing.metaobjectDefinitionByType) {
    return
  }
  const result = await graphql(`
    mutation CreateShadeDefinition($definition: MetaobjectDefinitionCreateInput!) {
      metaobjectDefinitionCreate(definition: $definition) { userErrors { field message } }
    }
  `, {
    definition: {
      name: config.definitionName,
      type: config.definitionType,
      access: { storefront: 'PUBLIC_READ' },
      displayNameKey: 'name',
      fieldDefinitions: [
        { key: 'name', name: 'Name', type: 'single_line_text_field', required: true },
        { key: 'code', name: 'Code', type: 'single_line_text_field', required: true },
        { key: 'colour_family', name: 'Colour family', type: 'single_line_text_field' },
        { key: 'undertone', name: 'Undertone', type: 'single_line_text_field' },
        { key: 'swatch_image', name: 'Swatch image', type: 'file_reference' },
        { key: 'lifestyle_image', name: 'Lifestyle image', type: 'file_reference' },
        { key: 'colour_hex', name: 'Colour hex', type: 'color' },
        { key: 'description', name: 'Description', type: 'multi_line_text_field' },
        { key: 'display_order', name: 'Display order', type: 'number_integer', required: true },
      ],
    },
  })
  userErrors(result.metaobjectDefinitionCreate)
}

async function upsertShade(operation: Extract<CatalogueOperation, { action: 'ensure-shade' }>): Promise<void> {
  const result = await graphql(`
    mutation UpsertShade($handle: MetaobjectHandleInput!, $metaobject: MetaobjectUpsertInput!) {
      metaobjectUpsert(handle: $handle, metaobject: $metaobject) { userErrors { field message } }
    }
  `, {
    handle: { type: config.definitionType, handle: operation.handle },
    metaobject: {
      fields: [
        { key: 'name', value: operation.name },
        { key: 'code', value: operation.code },
        { key: 'display_order', value: String(operation.displayOrder) },
      ],
    },
  })
  userErrors(result.metaobjectUpsert)
}

async function ensureMetafieldDefinition(operation: Extract<CatalogueOperation, { action: 'ensure-metafield-definition' }>): Promise<void> {
  const existing = await graphql(`
    query Definition($ownerType: MetafieldOwnerType!, $key: String!) {
      metafieldDefinitions(first: 1, ownerType: $ownerType, namespace: "custom", key: $key) {
        nodes { type { name } access { storefront } }
      }
    }
  `, { ownerType: operation.ownerType, key: operation.key })
  const found = existing.metafieldDefinitions.nodes[0]
  if (found?.type.name === operation.type && (operation.storefront === 'NONE' || found.access.storefront === 'PUBLIC_READ')) {
    return
  }
  if (!found) {
    const validations = operation.key === 'shade' ? [{ name: 'metaobject_definition_id', value: await shadeDefinitionId() }] : []
    const created = await graphql(`
      mutation CreateDefinition($definition: MetafieldDefinitionInput!) {
        metafieldDefinitionCreate(definition: $definition) { userErrors { field message } }
      }
    `, {
      definition: {
        namespace: 'custom',
        key: operation.key,
        name: operation.name,
        ownerType: operation.ownerType,
        type: operation.type,
        access: { storefront: operation.storefront },
        validations,
      },
    })
    userErrors(created.metafieldDefinitionCreate)
    return
  }
  const updated = await graphql(`
    mutation UpdateDefinition($definition: MetafieldDefinitionUpdateInput!) {
      metafieldDefinitionUpdate(definition: $definition) { userErrors { field message } }
    }
  `, {
    definition: {
      namespace: 'custom',
      key: operation.key,
      ownerType: operation.ownerType,
      access: { storefront: operation.storefront },
    },
  })
  userErrors(updated.metafieldDefinitionUpdate)
}

async function shadeDefinitionId(): Promise<string> {
  const result = await graphql(`
    query { metaobjectDefinitionByType(type: "hair_shade") { id } }
  `)
  if (!result.metaobjectDefinitionByType) {
    throw new Error('The hair_shade definition was not available.')
  }
  return result.metaobjectDefinitionByType.id
}

async function productByHandle(handle: string): Promise<ProductRecord | null> {
  const result = await graphql(`
    query Product($handle: String!) {
      productByHandle(handle: $handle) {
        id
        options { id name }
        variants(first: 100) {
          nodes { id sku selectedOptions { name value } }
        }
      }
    }
  `, { handle })
  return result.productByHandle
}

async function renameOption(handle: string, from: string): Promise<void> {
  const product = await requiredProduct(handle)
  const option = product.options.find(item => item.name === from)
  if (!option || option.name === 'Colour') {
    return
  }
  const result = await graphql(`
    mutation RenameOption($productId: ID!, $option: OptionUpdateInput!) {
      productOptionUpdate(productId: $productId, option: $option, variantStrategy: LEAVE_AS_IS) {
        userErrors { field message }
      }
    }
  `, { productId: product.id, option: { id: option.id, name: 'Colour' } })
  userErrors(result.productOptionUpdate)
}

async function addOptionValues(handle: string, optionName: string, values: string[]): Promise<void> {
  const product = await requiredProduct(handle)
  const option = product.options.find(item => item.name === optionName || (optionName === 'Colour' && /^(?:shade|color)$/i.test(item.name)))
  if (!option) {
    throw new Error(`Option ${optionName} was not found on ${handle}.`)
  }
  const result = await graphql(`
    mutation AddOptionValues($productId: ID!, $option: OptionUpdateInput!, $values: [OptionValueCreateInput!]) {
      productOptionUpdate(productId: $productId, option: $option, optionValuesToAdd: $values, variantStrategy: LEAVE_AS_IS) {
        userErrors { field message }
      }
    }
  `, { productId: product.id, option: { id: option.id }, values: values.map(name => ({ name })) })
  userErrors(result.productOptionUpdate)
}

async function createProduct(handle: string): Promise<void> {
  if (await productByHandle(handle)) {
    throw new Error(`${handle} already exists. Run the plan again before creating variants.`)
  }
  const product = config.products.find(item => item.handle === handle)
  const variants = buildDesiredCatalogue(config).filter(variant => variant.productHandle === handle)
  if (!product) {
    throw new Error(`Product ${handle} is not configured.`)
  }
  const result = await graphql(`
    mutation CreateCatalogueProduct($input: ProductSetInput!) {
      productSet(input: $input, synchronous: true) { userErrors { field message } }
    }
  `, {
    input: {
      title: product.title,
      handle: product.handle,
      vendor: config.vendor,
      productType: config.productType,
      status: 'ACTIVE',
      productOptions: [
        { name: 'Colour', values: [...new Set(variants.map(variant => variant.shadeName))].map(name => ({ name })) },
        { name: 'Length', values: [...new Set(variants.map(variant => variant.lengthLabel))].map(name => ({ name })) },
      ],
      variants: variants.map(variant => ({
        optionValues: [
          { optionName: 'Colour', name: variant.shadeName },
          { optionName: 'Length', name: variant.lengthLabel },
        ],
        price: variant.price,
        sku: variant.sku,
        inventoryPolicy: 'DENY',
        inventoryItem: { sku: variant.sku, tracked: true },
      })),
    },
  })
  userErrors(result.productSet)
}

async function createVariants(handle: string, skus: string[]): Promise<void> {
  const product = await requiredProduct(handle)
  const variants = buildDesiredCatalogue(config).filter(variant => skus.includes(variant.sku))
  const result = await graphql(`
    mutation CreateVariants($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
      productVariantsBulkCreate(productId: $productId, variants: $variants, strategy: PRESERVE_STANDALONE_VARIANT) {
        userErrors { field message }
      }
    }
  `, {
    productId: product.id,
    variants: variants.map(variant => ({
      price: variant.price,
      inventoryPolicy: 'DENY',
      inventoryItem: { sku: variant.sku, tracked: true },
      optionValues: [
        { optionName: 'Colour', name: variant.shadeName },
        { optionName: 'Length', name: variant.lengthLabel },
      ],
    })),
  })
  userErrors(result.productVariantsBulkCreate)
}

async function assignSku(operation: Extract<CatalogueOperation, { action: 'assign-sku' }>): Promise<void> {
  const product = await requiredProduct(operation.productHandle)
  const variant = product.variants.nodes.find(item => item.selectedOptions.some(option => option.value === operation.shade) && item.selectedOptions.some(option => option.value === operation.length))
  if (!variant) {
    throw new Error(`No ${operation.shade} / ${operation.length} variant was found on ${operation.productHandle}.`)
  }
  if (variant.sku === operation.sku) {
    return
  }
  const result = await graphql(`
    mutation AssignSku($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
      productVariantsBulkUpdate(productId: $productId, variants: $variants, allowPartialUpdates: false) {
        userErrors { field message }
      }
    }
  `, {
    productId: product.id,
    variants: [{ id: variant.id, inventoryPolicy: 'DENY', inventoryItem: { sku: operation.sku, tracked: true } }],
  })
  userErrors(result.productVariantsBulkUpdate)
}

async function setProductMetafield(operation: Extract<CatalogueOperation, { action: 'set-product-metafield' }>): Promise<void> {
  const product = await requiredProduct(operation.productHandle)
  await metafieldsSet([{
    ownerId: product.id,
    namespace: 'custom',
    key: operation.key,
    type: operation.type,
    value: operation.value,
  }])
}

async function setVariantMetafields(operation: Extract<CatalogueOperation, { action: 'set-variant-metafields' }>): Promise<void> {
  const variantId = await variantIdBySku(operation.sku)
  const shadeReference = await shadeMetaobjectId(operation.shadeHandle)
  await metafieldsSet([
    { ownerId: variantId, namespace: 'custom', key: 'shade', type: 'metaobject_reference', value: shadeReference },
    { ownerId: variantId, namespace: 'custom', key: 'length_inches', type: 'number_integer', value: String(operation.lengthInches) },
  ])
}

async function metafieldsSet(metafields: { ownerId: string, namespace: string, key: string, type: string, value: string }[]): Promise<void> {
  const result = await graphql(`
    mutation SetMetafields($metafields: [MetafieldsSetInput!]!) {
      metafieldsSet(metafields: $metafields) { userErrors { field message } }
    }
  `, { metafields })
  userErrors(result.metafieldsSet)
}

async function shadeMetaobjectId(handle: string): Promise<string> {
  const result = await graphql(`
    query Shade($handle: MetaobjectHandleInput!) {
      metaobjectByHandle(handle: $handle) { id }
    }
  `, { handle: { type: config.definitionType, handle } })
  if (!result.metaobjectByHandle) {
    throw new Error(`Shade ${handle} was not found.`)
  }
  return result.metaobjectByHandle.id
}

async function variantIdBySku(sku: string): Promise<string> {
  const result = await graphql(`
    query Variant($query: String!) { productVariants(first: 2, query: $query) { nodes { id } } }
  `, { query: `sku:${sku}` })
  const variant = result.productVariants.nodes[0]
  if (!variant || result.productVariants.nodes.length !== 1) {
    throw new Error(`SKU ${sku} was not found exactly once.`)
  }
  return variant.id
}

async function createCollection(handle: string, title: string): Promise<void> {
  if (await collectionByHandle(handle)) {
    return
  }
  const result = await graphql(`
    mutation CreateCollection($collection: CollectionCreateInput!) {
      collectionCreate(collection: $collection) { userErrors { field message } }
    }
  `, { collection: { title, handle } })
  userErrors(result.collectionCreate)
}

async function addToCollection(handle: string, productHandles: string[]): Promise<void> {
  const collection = await collectionByHandle(handle)
  if (!collection) {
    throw new Error(`Collection ${handle} was not found.`)
  }
  const productIds = []
  for (const productHandle of productHandles) {
    const product = await requiredProduct(productHandle)
    productIds.push(product.id)
  }
  const result = await graphql(`
    mutation AddProducts($id: ID!, $productIds: [ID!]!) {
      collectionAddProducts(id: $id, productIds: $productIds) { userErrors { field message } }
    }
  `, { id: collection.id, productIds })
  userErrors(result.collectionAddProducts)
}

async function publishHeadless(plan: CataloguePlan): Promise<void> {
  const publications = await graphql(`
    query { publications(first: 20) { nodes { id catalog { title } } } }
  `)
  const matches = publications.publications.nodes.filter(publication => isIkonaDevelopmentHeadless(publication.catalog?.title ?? ''))
  const publication = matches.length === 1 ? matches[0] : null
  if (!publication) {
    throw new Error('Ikona Development Headless was not found exactly once. Nothing was published.')
  }
  const publishOperation = plan.operations.find(operation => operation.action === 'publish')
  if (!publishOperation || publishOperation.action !== 'publish') {
    return
  }
  if (publishOperation.publicationId !== publication.id) {
    throw new Error('The planned publication does not match Ikona Development Headless. Nothing was published.')
  }
  const handles = [...publishOperation.productHandles, ...publishOperation.collectionHandles]
  for (const handle of handles) {
    const product = await productByHandle(handle)
    const collection = product ? null : await collectionByHandle(handle)
    const owner = product ?? collection
    if (!owner) {
      throw new Error(`${handle} was not found for Headless publication.`)
    }
    const current = product
      ? await graphql(`
        query PublishedProduct($id: ID!, $publicationId: ID!) {
          product(id: $id) { publishedOnPublication(publicationId: $publicationId) }
        }
      `, { id: owner.id, publicationId: publication.id })
      : await graphql(`
        query PublishedCollection($id: ID!, $publicationId: ID!) {
          collection(id: $id) { publishedOnPublication(publicationId: $publicationId) }
        }
      `, { id: owner.id, publicationId: publication.id })
    if (current.product?.publishedOnPublication || current.collection?.publishedOnPublication) {
      continue
    }
    const result = await graphql(`
      mutation Publish($id: ID!, $publicationId: ID!) {
        publishablePublish(id: $id, input: [{ publicationId: $publicationId }]) { userErrors { field message } }
      }
    `, { id: owner.id, publicationId: publication.id })
    userErrors(result.publishablePublish)
  }
}

async function writeInventory(write: { sku: string, location: string, quantity: number, compareQuantity: number }): Promise<void> {
  const locations = await graphql(`
    query { locations(first: 20) { nodes { id name } } }
  `)
  const location = locations.locations.nodes.find(item => item.name === write.location)
  const variant = await graphql(`
    query Variant($query: String!) { productVariants(first: 1, query: $query) { nodes { inventoryItem { id } } } }
  `, { query: `sku:${write.sku}` })
  const inventoryItemId = variant.productVariants.nodes[0]?.inventoryItem.id
  if (!location || !inventoryItemId) {
    throw new Error(`Inventory for ${write.sku} was not written because the location or item was not found.`)
  }
  const result = await graphql(`
    mutation SetInventory($input: InventorySetQuantitiesInput!) {
      inventorySetQuantities(input: $input) { userErrors { field message } }
    }
  `, {
    input: {
      name: 'available',
      reason: 'correction',
      quantities: [{
        inventoryItemId,
        locationId: location.id,
        quantity: write.quantity,
        changeFromQuantity: write.compareQuantity,
      }],
    },
  })
  userErrors(result.inventorySetQuantities)
}

async function collectionByHandle(handle: string): Promise<{ id: string } | null> {
  const result = await graphql(`
    query Collection($handle: String!) { collectionByHandle(handle: $handle) { id } }
  `, { handle })
  return result.collectionByHandle
}

async function requiredProduct(handle: string): Promise<ProductRecord> {
  const product = await productByHandle(handle)
  if (!product) {
    throw new Error(`Product ${handle} was not found.`)
  }
  return product
}

interface ProductPage {
  products: {
    pageInfo: { hasNextPage: boolean, endCursor: string | null }
    nodes: {
      id: string
      handle: string
      title: string
      description: string
      publishedOnPublication?: boolean
      options: { id: string, name: string, values: string[] }[]
      featuredMedia: { id: string } | null
      metafields: { nodes: { namespace: string, key: string, value: string }[] }
      variants: {
        pageInfo: { hasNextPage: boolean }
        nodes: {
          id: string
          sku: string | null
          price: string
          inventoryPolicy: string
          inventoryQuantity: number | null
          selectedOptions: { name: string, value: string }[]
          inventoryItem: { tracked: boolean } | null
          metafields: { nodes: { namespace: string, key: string, value: string }[] }
        }[]
      }
    }[]
  }
}

interface DefinitionNode {
  namespace: string
  key: string
  type: { name: string }
  access: { storefront: string | null }
}

interface ProductRecord {
  id: string
  options: { id: string, name: string }[]
  variants: { nodes: { id: string, sku: string | null, selectedOptions: { name: string, value: string }[] }[] }
}

const snapshot = await readSnapshot()
const plan = buildCataloguePlan({
  domain,
  config,
  snapshot,
  inventory,
  publish: args.publish,
})
if (args.command === 'plan') {
  writePlan(plan)
  process.stdout.write(`${summarise(plan)}\n`)
}
else {
  await applyPlan(plan)
  process.stdout.write('Catalogue apply finished. This development-store result does not prove Grow.\n')
}
