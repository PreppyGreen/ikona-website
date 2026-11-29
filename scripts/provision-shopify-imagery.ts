import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { adminGraphql } from '../shared/shopify/admin-token.ts'
import { buildImageryPlan, type ImageryConfig, type ImageryOperation, type ImagerySnapshot } from '../shared/shopify/catalogue-imagery.ts'
import { DEVELOPMENT_STORE_DOMAIN, isIkonaDevelopmentHeadless } from '../shared/shopify/catalogue-provision.ts'
import { normaliseStoreDomain } from '../shared/shopify/config.ts'
import { ShopifyRequestError } from '../shared/shopify/errors.ts'
import { sanitiseShopifyText } from '../shared/shopify/sanitize.ts'

const root = resolve(import.meta.dirname, '..')
const imageryRoot = resolve(root, 'config/catalogue/imagery')
const domain = normaliseStoreDomain(process.env.NUXT_SHOPIFY_STORE_DOMAIN)
const clientId = process.env.NUXT_SHOPIFY_ADMIN_CLIENT_ID?.trim() ?? ''
const clientSecret = process.env.NUXT_SHOPIFY_ADMIN_CLIENT_SECRET?.trim() ?? ''
const secrets = [clientId, clientSecret].filter(secret => secret.length >= 8)
const command = process.argv[2]
const confirm = process.argv.includes('--confirm')

function fail(message: string): never {
  process.stderr.write(`${sanitiseShopifyText(message, secrets)}\n`)
  process.exit(2)
}

if (command !== 'plan' && command !== 'apply') {
  fail('Use plan or apply.')
}
if (command === 'apply' && !confirm) {
  fail('Imagery apply requires --confirm. No Shopify changes were made.')
}
if (domain !== DEVELOPMENT_STORE_DOMAIN || clientId === '' || clientSecret === '') {
  fail(domain === DEVELOPMENT_STORE_DOMAIN
    ? 'Admin API client credentials are not available.'
    : 'Refusing to call Shopify because the store domain is not the IKONA development store.')
}

const imagery = JSON.parse(readFileSync(resolve(root, 'config/catalogue/imagery.json'), 'utf8')) as ImageryConfig

interface GraphqlResult {
  [key: string]: GraphqlResult | GraphqlResult[] | string | number | boolean | null | undefined
}

async function graphql(query: string, variables?: Record<string, unknown>): Promise<GraphqlResult> {
  let attempt = 0
  while (true) {
    try {
      const result = await adminGraphql<GraphqlResult>({ storeDomain: domain!, clientId, clientSecret, query, variables })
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

function userErrors(payload: GraphqlResult | undefined, label: string): void {
  const errors = Array.isArray(payload?.userErrors) ? payload.userErrors : []
  const message = errors.map(error => typeof error.message === 'string' ? error.message : '').filter(Boolean).join('; ')
  if (message) {
    throw new Error(sanitiseShopifyText(`${label}: ${message}`, secrets))
  }
}

function nodes(value: GraphqlResult | undefined): GraphqlResult[] {
  const list = value?.nodes
  return Array.isArray(list) ? list.filter(item => item && typeof item === 'object' && !Array.isArray(item)) : []
}

function text(value: GraphqlResult | GraphqlResult[] | string | number | boolean | null | undefined): string {
  return typeof value === 'string' ? value : ''
}

async function readSnapshot(): Promise<ImagerySnapshot> {
  const scopes = await graphql(`query { currentAppInstallation { accessScopes { handle } } }`)
  const products = await graphql(`
    query {
      products(first: 20) {
        nodes {
          handle
          media(first: 30) { nodes { id alt } }
          variants(first: 30) { nodes { id sku media(first: 5) { nodes { alt } } } }
        }
      }
    }
  `)
  const collections = await graphql(`
    query { collections(first: 20) { nodes { handle image { url altText } } } }
  `)
  const shades = await graphql(`
    query { metaobjects(type: "hair_shade", first: 20) { nodes { handle field(key: "swatch_image") { value reference { ... on MediaImage { alt } } } } } }
  `)
  const collectionFile = await graphql(`
    query {
      files(first: 5, query: "filename:hair-extensions-collection.jpg") {
        nodes { alt fileStatus ... on MediaImage { image { url } } }
      }
    }
  `)
  const publications = await graphql(`query { publications(first: 20) { nodes { id catalog { title } } } }`)
  const publicationNodes = nodes(publications.publications as GraphqlResult).map(publication => ({
    id: text(publication.id),
    name: text((publication.catalog as GraphqlResult | undefined)?.title),
  }))
  const headless = publicationNodes.filter(publication => isIkonaDevelopmentHeadless(publication.name))
  const membership = headless.length === 1
    ? await graphql(`
      query Membership($id: ID!) {
        products(first: 20) { nodes { handle publishedOnPublication(publicationId: $id) } }
        collections(first: 20) { nodes { handle publishedOnPublication(publicationId: $id) } }
      }
    `, { id: headless[0]?.id })
    : null
  return {
    scopes: nodes(scopes.currentAppInstallation as GraphqlResult).length
      ? []
      : ((scopes.currentAppInstallation as GraphqlResult).accessScopes as GraphqlResult[]).map(scope => text(scope.handle)),
    products: nodes(products.products as GraphqlResult).map(product => ({
      handle: text(product.handle),
      media: nodes(product.media as GraphqlResult).map(media => ({ id: text(media.id), alt: text(media.alt) || null })),
      variants: nodes(product.variants as GraphqlResult).map(variant => ({
        id: text(variant.id),
        sku: text(variant.sku),
        mediaAlts: nodes(variant.media as GraphqlResult).map(media => text(media.alt)),
      })),
    })),
    collections: nodes(collections.collections as GraphqlResult).map(collection => ({
      handle: text(collection.handle),
      alt: text((collection.image as GraphqlResult | undefined)?.altText) || null,
      imageUrl: text((collection.image as GraphqlResult | undefined)?.url) || null,
    })),
    shades: nodes(shades.metaobjects as GraphqlResult).map(shade => ({
      handle: text(shade.handle),
      hasSwatch: text((shade.field as GraphqlResult | undefined)?.value) !== '',
      swatchAlt: text(((shade.field as GraphqlResult | undefined)?.reference as GraphqlResult | undefined)?.alt) || null,
    })),
    files: nodes(collectionFile.files as GraphqlResult).map(file => ({
      alt: text(file.alt) || null,
      url: text((file.image as GraphqlResult | undefined)?.url) || null,
      status: text(file.fileStatus),
    })),
    publications: publicationNodes,
    publishedProducts: membership
      ? nodes(membership.products as GraphqlResult).filter(product => product.publishedOnPublication === true).map(product => text(product.handle))
      : null,
    publishedCollections: membership
      ? nodes(membership.collections as GraphqlResult).filter(collection => collection.publishedOnPublication === true).map(collection => text(collection.handle))
      : null,
  }
}

function scopeHandles(data: GraphqlResult): string[] {
  const installation = data.currentAppInstallation as GraphqlResult
  const scopes = installation.accessScopes
  return Array.isArray(scopes) ? scopes.map(scope => text((scope as GraphqlResult).handle)) : []
}

async function commerceFingerprint(): Promise<string[]> {
  const data = await graphql(`
    query {
      products(first: 20) {
        nodes { handle variants(first: 100) { nodes { sku price inventoryQuantity } } }
      }
    }
  `)
  return nodes(data.products as GraphqlResult).flatMap(product => nodes(product.variants as GraphqlResult).map(variant =>
    `${text(product.handle)}|${text(variant.sku)}|${text(variant.price)}|${String(variant.inventoryQuantity ?? '')}`,
  )).sort()
}

interface StagedTarget {
  url: string
  resourceUrl: string
  parameters: { name: string, value: string }[]
}

async function stage(filename: string, bytes: Uint8Array, resource: 'IMAGE' | 'FILE' | 'COLLECTION_IMAGE'): Promise<StagedTarget> {
  const staged = await graphql(`
    mutation Stage($input: [StagedUploadInput!]!) {
      stagedUploadsCreate(input: $input) {
        stagedTargets { url resourceUrl parameters { name value } }
        userErrors { field message }
      }
    }
  `, {
    input: [{ filename, mimeType: 'image/jpeg', resource, fileSize: String(bytes.length), httpMethod: 'POST' }],
  })
  userErrors(staged.stagedUploadsCreate as GraphqlResult, filename)
  const target = nodes({ nodes: (staged.stagedUploadsCreate as GraphqlResult).stagedTargets } as GraphqlResult)[0]
    ?? ((staged.stagedUploadsCreate as GraphqlResult).stagedTargets as GraphqlResult[] | undefined)?.[0]
  if (!target || typeof target === 'string') {
    throw new Error(`Shopify did not provide an upload target for ${filename}.`)
  }
  const parameters = Array.isArray(target.parameters)
    ? target.parameters.filter(item => item && typeof item === 'object').map(item => ({ name: text(item.name), value: text(item.value) }))
    : []
  const form = new FormData()
  for (const parameter of parameters) {
    form.append(parameter.name, parameter.value)
  }
  form.append('file', new Blob([bytes], { type: 'image/jpeg' }), filename)
  const response = await fetch(text(target.url), { method: 'POST', body: form })
  if (!response.ok) {
    throw new Error(`Image upload for ${filename} was not accepted.`)
  }
  return { url: text(target.url), resourceUrl: text(target.resourceUrl), parameters }
}

function fileBytes(filename: string): Uint8Array {
  return new Uint8Array(readFileSync(resolve(imageryRoot, filename)))
}

async function productId(handle: string): Promise<string> {
  const data = await graphql(`query Product($handle: String!) { productByHandle(handle: $handle) { id } }`, { handle })
  const id = text((data.productByHandle as GraphqlResult | undefined)?.id)
  if (!id) {
    throw new Error(`Product ${handle} was not found.`)
  }
  return id
}

async function addProductImages(operations: Extract<ImageryOperation, { action: 'add-product-image' }>[]): Promise<void> {
  const grouped = new Map<string, typeof operations>()
  for (const operation of operations) {
    const list = grouped.get(operation.productHandle) ?? []
    list.push(operation)
    grouped.set(operation.productHandle, list)
  }
  for (const [handle, images] of grouped) {
    const id = await productId(handle)
    const uploaded = []
    for (const image of images) {
      const target = await stage(image.file, fileBytes(image.file), 'IMAGE')
      uploaded.push({ originalSource: target.resourceUrl, alt: image.alt, mediaContentType: 'IMAGE' })
    }
    const result = await graphql(`
      mutation AddMedia($product: ProductUpdateInput!, $media: [CreateMediaInput!]) {
        productUpdate(product: $product, media: $media) { userErrors { field message } }
      }
    `, { product: { id }, media: uploaded })
    userErrors(result.productUpdate as GraphqlResult, handle)
  }
}

interface ReadyMedia {
  id: string
  alt: string
  status: string
  url: string
}

async function productMedia(handle: string): Promise<ReadyMedia[]> {
  const id = await productId(handle)
  const data = await graphql(`
    query Media($id: ID!) {
      product(id: $id) { media(first: 30) { nodes { id alt status ... on MediaImage { image { url } } } } }
    }
  `, { id })
  return nodes((data.product as GraphqlResult).media as GraphqlResult).map(media => ({
    id: text(media.id),
    alt: text(media.alt),
    status: text(media.status),
    url: text((media.image as GraphqlResult | undefined)?.url),
  }))
}

async function waitForMedia(handles: string[], alts: string[]): Promise<void> {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const pending = []
    for (const handle of handles) {
      const media = await productMedia(handle)
      for (const alt of alts) {
        const match = media.find(item => item.alt === alt)
        if (match?.status === 'FAILED') {
          throw new Error(`Shopify could not process the image for ${handle}.`)
        }
        if (!match || match.status !== 'READY' || match.url === '') {
          pending.push(alt)
        }
      }
    }
    if (pending.length === 0) {
      return
    }
    await new Promise(resolveDelay => setTimeout(resolveDelay, 2000))
  }
  throw new Error('Shopify did not finish processing an image in time.')
}

async function feature(operation: Extract<ImageryOperation, { action: 'feature-product-image' }>): Promise<void> {
  const id = await productId(operation.productHandle)
  const media = await productMedia(operation.productHandle)
  const image = media.find(item => item.alt === operation.alt)
  if (!image || media[0]?.id === image.id) {
    return
  }
  const result = await graphql(`
    mutation Reorder($id: ID!, $moves: [MoveInput!]!) {
      productReorderMedia(id: $id, moves: $moves) { userErrors { field message } }
    }
  `, { id, moves: [{ id: image.id, newPosition: '0' }] })
  userErrors((result.productReorderMedia as GraphqlResult), operation.productHandle)
}

async function filesAllowed(): Promise<boolean> {
  try {
    const probe = await graphql(`
      mutation Probe($input: [StagedUploadInput!]!) {
        stagedUploadsCreate(input: $input) { userErrors { field message } }
      }
    `, { input: [{ filename: 'ikona-dev-permission-probe.jpg', mimeType: 'image/jpeg', resource: 'FILE', fileSize: '1', httpMethod: 'POST' }] })
    userErrors(probe.stagedUploadsCreate as GraphqlResult, 'shade files')
    return true
  }
  catch (error) {
    if (denied(error) || (error instanceof Error && error.message.includes('access'))) {
      return false
    }
    throw error
  }
}

interface ReadyFile {
  id: string
  url: string
}

async function fileByName(filename: string, alt: string): Promise<ReadyFile | null> {
  const data = await graphql(`
    query Files($query: String!) {
      files(first: 20, query: $query) {
        nodes { id alt fileStatus ... on MediaImage { image { url } } }
      }
    }
  `, { query: `filename:${JSON.stringify(filename)}` })
  const match = nodes(data.files as GraphqlResult).find(file => text(file.alt) === alt && text(file.fileStatus) === 'READY' && text((file.image as GraphqlResult | undefined)?.url) !== '')
  if (!match) {
    return null
  }
  return { id: text(match.id), url: text((match.image as GraphqlResult | undefined)?.url) }
}

async function waitForFile(id: string, label: string): Promise<ReadyFile> {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const current = await graphql(`
      query File($id: ID!) { node(id: $id) { ... on MediaImage { id fileStatus image { url } } } }
    `, { id })
    const node = current.node as GraphqlResult | undefined
    const status = text(node?.fileStatus)
    const url = text((node?.image as GraphqlResult | undefined)?.url)
    if (status === 'READY' && url !== '') {
      return { id: text(node?.id), url }
    }
    if (status === 'FAILED') {
      throw new Error(`Shopify could not process ${label}.`)
    }
    await new Promise(resolveDelay => setTimeout(resolveDelay, 2000))
  }
  throw new Error(`${label} did not finish processing.`)
}

async function ensureFile(filename: string, alt: string, label: string): Promise<ReadyFile> {
  const existing = await fileByName(filename, alt)
  if (existing) {
    return existing
  }
  const target = await stage(filename, fileBytes(filename), 'FILE')
  const created = await graphql(`
    mutation CreateFile($files: [FileCreateInput!]!) {
      fileCreate(files: $files) { files { id } userErrors { field message } }
    }
  `, { files: [{ originalSource: target.resourceUrl, contentType: 'IMAGE', alt, filename, duplicateResolutionMode: 'APPEND_UUID' }] })
  userErrors(created.fileCreate as GraphqlResult, label)
  const fileId = text(((created.fileCreate as GraphqlResult).files as GraphqlResult[] | undefined)?.[0]?.id)
  if (!fileId) {
    throw new Error(`${label} was not created.`)
  }
  return waitForFile(fileId, label)
}

async function addSwatch(operation: Extract<ImageryOperation, { action: 'add-shade-swatch' }>): Promise<void> {
  const file = await ensureFile(operation.file, operation.alt, operation.shadeHandle)
  const shade = await graphql(`
    query Shade($handle: MetaobjectHandleInput!) { metaobjectByHandle(handle: $handle) { id } }
  `, { handle: { type: 'hair_shade', handle: operation.shadeHandle } })
  const shadeId = text((shade.metaobjectByHandle as GraphqlResult | undefined)?.id)
  const result = await graphql(`
    mutation Swatch($id: ID!, $metaobject: MetaobjectUpdateInput!) {
      metaobjectUpdate(id: $id, metaobject: $metaobject) { userErrors { field message } }
    }
  `, { id: shadeId, metaobject: { fields: [{ key: 'swatch_image', value: file.id }] } })
  userErrors(result.metaobjectUpdate as GraphqlResult, operation.shadeHandle)
}

async function associateVariants(operations: Extract<ImageryOperation, { action: 'associate-variant-media' }>[]): Promise<void> {
  const grouped = new Map<string, typeof operations>()
  for (const operation of operations) {
    const list = grouped.get(operation.productHandle) ?? []
    list.push(operation)
    grouped.set(operation.productHandle, list)
  }
  for (const [handle, items] of grouped) {
    const id = await productId(handle)
    const data = await graphql(`
      query Product($id: ID!) {
        product(id: $id) {
          media(first: 30) { nodes { id alt } }
          variants(first: 30) { nodes { id sku media(first: 5) { nodes { alt } } } }
        }
      }
    `, { id })
    const product = data.product as GraphqlResult
    const media = nodes(product.media as GraphqlResult)
    const variants = nodes(product.variants as GraphqlResult)
    const variantMedia = []
    for (const item of items) {
      const image = media.find(entry => text(entry.alt) === item.alt)
      if (!image) {
        throw new Error(`Shade image was not ready for ${handle}.`)
      }
      for (const sku of item.skus) {
        const variant = variants.find(entry => text(entry.sku) === sku)
        const already = variant ? nodes(variant.media as GraphqlResult).some(entry => text(entry.alt) === item.alt) : false
        if (!variant) {
          throw new Error(`${sku} was not found.`)
        }
        if (!already) {
          variantMedia.push({ variantId: text(variant.id), mediaIds: [text(image.id)] })
        }
      }
    }
    if (variantMedia.length === 0) {
      continue
    }
    const result = await graphql(`
      mutation Append($productId: ID!, $variantMedia: [ProductVariantAppendMediaInput!]!) {
        productVariantAppendMedia(productId: $productId, variantMedia: $variantMedia) { userErrors { field message } }
      }
    `, { productId: id, variantMedia })
    userErrors(result.productVariantAppendMedia as GraphqlResult, handle)
  }
}

async function ensureCollectionFile(operation: Extract<ImageryOperation, { action: 'ensure-collection-file' }>): Promise<void> {
  const file = await ensureFile(operation.file, operation.alt, operation.collectionHandle)
  const found = await graphql(`query Collection($handle: String!) { collectionByHandle(handle: $handle) { id image { url } } }`, { handle: operation.collectionHandle })
  const collection = found.collectionByHandle as GraphqlResult
  if (text((collection.image as GraphqlResult | undefined)?.url) === file.url) {
    return
  }
  const result = await graphql(`
    mutation CollectionImage($collection: CollectionUpdateInput!) {
      collectionUpdate(collection: $collection) { userErrors { field message } }
    }
  `, { collection: { id: text(collection.id), image: { src: file.url, altText: operation.alt } } })
  userErrors(result.collectionUpdate as GraphqlResult, operation.collectionHandle)
}

async function detachMedia(operation: Extract<ImageryOperation, { action: 'detach-product-media' }>): Promise<void> {
  const media = (await productMedia(operation.productHandle)).find(item => item.alt === operation.alt)
  if (!media) {
    return
  }
  const id = await productId(operation.productHandle)
  const result = await graphql(`
    mutation Detach($files: [FileUpdateInput!]!) {
      fileUpdate(files: $files) { files { id } userErrors { field message } }
    }
  `, { files: [{ id: media.id, referencesToRemove: [id] }] })
  userErrors(result.fileUpdate as GraphqlResult, operation.productHandle)
  const retained = await graphql(`query File($id: ID!) { node(id: $id) { id } }`, { id: media.id })
  if (!text((retained.node as GraphqlResult | undefined)?.id)) {
    throw new Error('A detached image file was not retained.')
  }
}

async function collectionImage(operation: Extract<ImageryOperation, { action: 'set-collection-image' }>, productUrls: Map<string, string>): Promise<void> {
  const found = await graphql(`query Collection($handle: String!) { collectionByHandle(handle: $handle) { id image { altText } } }`, { handle: operation.collectionHandle })
  const collection = found.collectionByHandle as GraphqlResult
  if (text((collection.image as GraphqlResult | undefined)?.altText) === operation.alt) {
    return
  }
  let src = ''
  if (operation.reuseProductHandle && operation.reuseRole) {
    const product = imagery.products.find(item => item.handle === operation.reuseProductHandle)
    const image = product?.images.find(item => item.role === operation.reuseRole)
    src = productUrls.get(`${operation.reuseProductHandle}:${image?.alt ?? ''}`) ?? ''
  }
  else if (operation.file) {
    src = (await ensureFile(operation.file, operation.alt, operation.collectionHandle)).url
  }
  if (src === '') {
    throw new Error(`No source image was available for ${operation.collectionHandle}.`)
  }
  const result = await graphql(`
    mutation CollectionImage($collection: CollectionUpdateInput!) {
      collectionUpdate(collection: $collection) { userErrors { field message } }
    }
  `, { collection: { id: text(collection.id), image: { src, altText: operation.alt } } })
  userErrors(result.collectionUpdate as GraphqlResult, operation.collectionHandle)
}

async function publish(operation: Extract<ImageryOperation, { action: 'publish' }>): Promise<string[]> {
  const publications = await graphql(`query { publications(first: 20) { nodes { id catalog { title } } } }`)
  const matches = nodes(publications.publications as GraphqlResult)
    .map(publication => ({ id: text(publication.id), name: text((publication.catalog as GraphqlResult | undefined)?.title) }))
    .filter(publication => isIkonaDevelopmentHeadless(publication.name))
  if (matches.length !== 1 || matches[0]?.id !== operation.publicationId) {
    throw new Error('Ikona Development Headless was not verified. Nothing was published.')
  }
  const published: string[] = []
  for (const handle of operation.productHandles) {
    const product = await graphql(`
      query Product($handle: String!, $publicationId: ID!) {
        productByHandle(handle: $handle) { id publishedOnPublication(publicationId: $publicationId) }
      }
    `, { handle, publicationId: operation.publicationId })
    const owner = product.productByHandle as GraphqlResult | null
    if (!text(owner?.id)) {
      throw new Error(`Product ${handle} was not found for Headless publication.`)
    }
    if (owner?.publishedOnPublication === true) {
      continue
    }
    const result = await graphql(`
      mutation Publish($id: ID!, $publicationId: ID!) {
        publishablePublish(id: $id, input: [{ publicationId: $publicationId }]) { userErrors { field message } }
      }
    `, { id: text(owner?.id), publicationId: operation.publicationId })
    userErrors(result.publishablePublish as GraphqlResult, handle)
    published.push(`product ${handle}`)
  }
  for (const handle of operation.collectionHandles) {
    const collection = await graphql(`
      query Collection($handle: String!, $publicationId: ID!) {
        collectionByHandle(handle: $handle) { id publishedOnPublication(publicationId: $publicationId) }
      }
    `, { handle, publicationId: operation.publicationId })
    const owner = collection.collectionByHandle as GraphqlResult | null
    if (!text(owner?.id)) {
      throw new Error(`Collection ${handle} was not found for Headless publication.`)
    }
    if (owner?.publishedOnPublication === true) {
      continue
    }
    const result = await graphql(`
      mutation Publish($id: ID!, $publicationId: ID!) {
        publishablePublish(id: $id, input: [{ publicationId: $publicationId }]) { userErrors { field message } }
      }
    `, { id: text(owner?.id), publicationId: operation.publicationId })
    userErrors(result.publishablePublish as GraphqlResult, handle)
    published.push(`collection ${handle}`)
  }
  return published
}

const snapshot = await readSnapshot()
snapshot.scopes = scopeHandles(await graphql(`query { currentAppInstallation { accessScopes { handle } } }`))
const plan = buildImageryPlan(imagery, snapshot)
if (command === 'plan') {
  const counts: Record<string, number> = {}
  for (const operation of plan.operations) {
    counts[operation.action] = (counts[operation.action] ?? 0) + 1
  }
  process.stdout.write(`${JSON.stringify({ ...plan, operations: undefined, operationCounts: counts, publication: plan.operations.find(operation => operation.action === 'publish') ?? null }, null, 2)}\n`)
}
else {
  const before = await commerceFingerprint()
  const completed: string[] = []
  const imageOperations = plan.operations.filter(operation => operation.action === 'add-product-image')
  if (imageOperations.length > 0) {
    await addProductImages(imageOperations)
    for (const handle of new Set(imageOperations.map(operation => operation.productHandle))) {
      await waitForMedia([handle], imageOperations.filter(operation => operation.productHandle === handle).map(operation => operation.alt))
    }
    completed.push(...imageOperations.map(operation => `${operation.action} ${operation.productHandle} ${operation.role}`))
  }
  for (const operation of plan.operations) {
    if (operation.action === 'feature-product-image') {
      await feature(operation)
      completed.push(`${operation.action} ${operation.productHandle}`)
    }
  }
  const shadeOperations = plan.operations.filter(operation => operation.action === 'add-shade-swatch')
  let shadePermission = snapshot.scopes.includes('write_files')
  if (shadeOperations.length > 0) {
    shadePermission = await filesAllowed()
  }
  if (shadeOperations.length > 0 && shadePermission) {
    for (const operation of shadeOperations) {
      await addSwatch(operation)
      completed.push(`${operation.action} ${operation.shadeHandle}`)
    }
  }
  const variantOperations = plan.operations.filter(operation => operation.action === 'associate-variant-media')
  if (variantOperations.length > 0) {
    await associateVariants(variantOperations)
    completed.push(...variantOperations.map(operation => `${operation.action} ${operation.productHandle} ${operation.skus.length}`))
  }
  for (const operation of plan.operations) {
    if (operation.action === 'ensure-collection-file') {
      await ensureCollectionFile(operation)
      completed.push(`${operation.action} ${operation.collectionHandle}`)
    }
  }
  for (const operation of plan.operations) {
    if (operation.action === 'detach-product-media') {
      await detachMedia(operation)
      completed.push(`${operation.action} ${operation.productHandle}`)
    }
  }
  for (const operation of plan.operations) {
    if (operation.action === 'feature-product-image') {
      await feature(operation)
    }
  }
  const productUrls = new Map<string, string>()
  for (const product of imagery.products) {
    for (const media of await productMedia(product.handle)) {
      productUrls.set(`${product.handle}:${media.alt}`, media.url)
    }
  }
  for (const operation of plan.operations) {
    if (operation.action === 'set-collection-image') {
      await collectionImage(operation, productUrls)
      completed.push(`${operation.action} ${operation.collectionHandle}`)
    }
  }
  const publishOperation = plan.operations.find(operation => operation.action === 'publish')
  const published = publishOperation ? await publish(publishOperation) : []
  const after = await commerceFingerprint()
  if (before.join('\n') !== after.join('\n')) {
    fail('Prices, SKUs, or inventory changed during imagery provisioning.')
  }
  process.stdout.write(`${JSON.stringify({
    completed,
    published,
    publicationId: publishOperation?.publicationId ?? null,
    shadeUploads: shadePermission ? shadeOperations.length : 0,
    missingScopes: shadePermission ? plan.missingScopes : [...new Set([...plan.missingScopes, 'write_files'])],
    preserved: plan.preserved,
    commerceUnchanged: true,
  }, null, 2)}\n`)
}
