import { isIkonaDevelopmentHeadless } from './catalogue-provision.ts'

export interface ImageryImage {
  role: string
  file: string
  alt: string
}

export interface VariantShadeImage {
  productHandle: string
  shadeHandle: string
  shadeName: string
  file: string
  alt: string
  skus: string[]
}

export interface ImageryConfig {
  provisional: true
  source: string
  products: { handle: string, images: ImageryImage[], detachAlts?: string[] }[]
  shades: { handle: string, name: string, file: string, alt: string }[]
  variantImages: VariantShadeImage[]
  collections: { handle: string, file: string | null, alt: string, reuseProductHandle: string | null, reuseRole: string | null }[]
}

export interface ImagerySnapshot {
  scopes: string[]
  products: { handle: string, media: { id: string, alt: string | null }[], variants: { id: string, sku: string, mediaAlts: string[] }[] }[]
  collections: { handle: string, alt: string | null, imageUrl: string | null }[]
  shades: { handle: string, hasSwatch: boolean, swatchAlt?: string | null }[]
  files: { alt: string | null, url: string | null, status: string }[]
  publications: { id: string, name: string }[] | null
  publishedProducts: string[] | null
  publishedCollections: string[] | null
}

export type ImageryOperation =
  | { action: 'add-product-image', productHandle: string, role: string, file: string, alt: string }
  | { action: 'feature-product-image', productHandle: string, alt: string }
  | { action: 'add-shade-swatch', shadeHandle: string, file: string, alt: string }
  | { action: 'associate-variant-media', productHandle: string, alt: string, skus: string[] }
  | { action: 'detach-product-media', productHandle: string, alt: string }
  | { action: 'ensure-collection-file', collectionHandle: string, file: string, alt: string }
  | { action: 'set-collection-image', collectionHandle: string, alt: string, file: string | null, reuseProductHandle: string | null, reuseRole: string | null }
  | { action: 'publish', publicationId: string, productHandles: string[], collectionHandles: string[] }

export interface ImageryPlan {
  provisional: true
  source: string
  operations: ImageryOperation[]
  preserved: string[]
  conflicts: string[]
  missingScopes: string[]
  noChangesRequired: boolean
}

export function buildImageryPlan(config: ImageryConfig, snapshot: ImagerySnapshot): ImageryPlan {
  const operations: ImageryOperation[] = []
  const preserved: string[] = []
  const conflicts: string[] = []
  const missingScopes: string[] = []
  const canWriteFiles = snapshot.scopes.includes('write_files')
  const requireFiles = (needed: boolean) => {
    if (!needed || canWriteFiles) {
      return
    }
    missingScopes.push('write_files')
  }

  for (const product of config.products) {
    const remote = snapshot.products.find(item => item.handle === product.handle)
    const media = remote?.media ?? []
    const variants = remote?.variants ?? []
    if (!remote) {
      conflicts.push(`${product.handle} was not found. No images will be uploaded.`)
      continue
    }
    const shadeImages = (config.variantImages ?? []).filter(image => image.productHandle === product.handle)
    const managedAlts = new Set([...product.images.map(image => image.alt), ...shadeImages.map(image => image.alt)])
    const detachAlts = new Set(product.detachAlts ?? [])
    for (const image of product.images) {
      if (media.some(item => item.alt === image.alt)) {
        preserved.push(`${product.handle} already has the ${image.role} image.`)
      }
      else {
        operations.push({ action: 'add-product-image', productHandle: product.handle, role: image.role, file: image.file, alt: image.alt })
      }
    }
    for (const image of shadeImages) {
      if (!media.some(item => item.alt === image.alt)) {
        operations.push({ action: 'add-product-image', productHandle: product.handle, role: image.shadeHandle, file: image.file, alt: image.alt })
      }
      const missing = image.skus.filter(sku => {
        const variant = variants.find(item => item.sku === sku)
        if (!variant) {
          conflicts.push(`${sku} was not found for shade imagery.`)
          return false
        }
        return !variant.mediaAlts.includes(image.alt)
      })
      if (missing.length > 0) {
        operations.push({ action: 'associate-variant-media', productHandle: product.handle, alt: image.alt, skus: missing })
      }
    }
    for (const item of media) {
      const alt = item.alt ?? ''
      if (detachAlts.has(alt) && canWriteFiles) {
        continue
      }
      if (!managedAlts.has(item.alt ?? '')) {
        preserved.push(`Existing media on ${product.handle} will be kept.`)
      }
    }
    if (canWriteFiles) {
      for (const alt of detachAlts) {
        if (media.some(item => (item.alt ?? '') === alt)) {
          operations.push({ action: 'detach-product-media', productHandle: product.handle, alt })
        }
      }
    }
    else if ([...detachAlts].some(alt => media.some(item => (item.alt ?? '') === alt))) {
      requireFiles(true)
    }
    const primary = product.images.find(image => image.role === 'primary')
    if (primary && media[0]?.alt !== primary.alt) {
      operations.push({ action: 'feature-product-image', productHandle: product.handle, alt: primary.alt })
    }
  }

  const shadesNeeded = config.shades.filter((shade) => {
    const remote = snapshot.shades.find(item => item.handle === shade.handle)
    if (!remote?.hasSwatch) {
      return true
    }
    return remote.swatchAlt != null && remote.swatchAlt !== shade.alt
  })
  requireFiles(shadesNeeded.length > 0)
  if (canWriteFiles) {
    for (const shade of shadesNeeded) {
      operations.push({ action: 'add-shade-swatch', shadeHandle: shade.handle, file: shade.file, alt: shade.alt })
    }
  }
  for (const shade of config.shades) {
    const remote = snapshot.shades.find(item => item.handle === shade.handle)
    if (remote?.hasSwatch && (remote.swatchAlt == null || remote.swatchAlt === shade.alt)) {
      preserved.push(`${shade.handle} already has a swatch.`)
    }
  }

  for (const collection of config.collections) {
    const remote = snapshot.collections.find(item => item.handle === collection.handle)
    if (!remote) {
      conflicts.push(`Collection ${collection.handle} was not found. Its image will not be set.`)
      continue
    }
    if (remote.alt === collection.alt && !collection.file) {
      preserved.push(`Collection ${collection.handle} already has its image.`)
      continue
    }
    if (remote.alt && remote.alt !== collection.alt) {
      preserved.push(`Collection ${collection.handle} already has an image. It will be left unchanged.`)
      continue
    }
    if (collection.file) {
      const file = (snapshot.files ?? []).find(item => item.alt === collection.alt && item.status === 'READY' && item.url)
      const productStillCarriesIt = snapshot.products.some(product => product.media.some(media => media.alt === collection.alt))
      if (file && remote.alt === collection.alt && !productStillCarriesIt) {
        preserved.push(`Collection ${collection.handle} already uses its own file.`)
        continue
      }
      requireFiles(true)
      if (canWriteFiles) {
        operations.push({ action: 'ensure-collection-file', collectionHandle: collection.handle, file: collection.file, alt: collection.alt })
      }
      continue
    }
    if (remote.alt === collection.alt) {
      preserved.push(`Collection ${collection.handle} already has its image.`)
      continue
    }
    operations.push({
      action: 'set-collection-image',
      collectionHandle: collection.handle,
      alt: collection.alt,
      file: collection.file,
      reuseProductHandle: collection.reuseProductHandle,
      reuseRole: collection.reuseRole,
    })
  }

  if (snapshot.publications === null) {
    conflicts.push('Publications could not be read. Nothing will be published.')
  }
  else {
    const matches = snapshot.publications.filter(publication => isIkonaDevelopmentHeadless(publication.name))
    if (matches.length !== 1) {
      conflicts.push('Ikona Development Headless was not found exactly once. Nothing will be published to another channel.')
    }
    else {
      const publication = matches[0]
      const publishedProducts = new Set(snapshot.publishedProducts ?? [])
      const publishedCollections = new Set(snapshot.publishedCollections ?? [])
      const productHandles = config.products.map(product => product.handle).filter(handle => snapshot.publishedProducts === null || !publishedProducts.has(handle))
      const collectionHandles = config.collections.map(collection => collection.handle).filter(handle => snapshot.publishedCollections === null || !publishedCollections.has(handle))
      if (publication && (productHandles.length > 0 || collectionHandles.length > 0)) {
        operations.push({ action: 'publish', publicationId: publication.id, productHandles, collectionHandles })
      }
    }
  }

  return {
    provisional: true,
    source: config.source,
    operations,
    preserved,
    conflicts,
    missingScopes: [...new Set(missingScopes)].sort(),
    noChangesRequired: operations.length === 0 && conflicts.length === 0 && missingScopes.length === 0,
  }
}
