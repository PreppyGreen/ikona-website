import type { CollectionQuery, Metafield, Money, ProductQuery, ProductVariantNode, ShopifyImage } from './types.ts'

const SHADE_OPTION = /shade|colour|color/i
const LENGTH_OPTION = /length/i

export interface CatalogueVariant {
  id: string
  title: string
  sku: string | null
  availableForSale: boolean
  quantityAvailable: number | null
  selectedOptions: { name: string, value: string }[]
  shade: string | null
  length: string | null
  price: Money
  image: ShopifyImage | null
}

export interface CatalogueProduct {
  id: string
  handle: string
  title: string
  description: string
  options: { name: string, values: string[] }[]
  shadeValues: string[]
  lengthValues: string[]
  variants: CatalogueVariant[]
  variantsTruncated: boolean
  metafields: Metafield[]
  images: ShopifyImage[]
  gbp: boolean
}

export interface CatalogueCollection {
  id: string
  handle: string
  title: string
  description: string
  image: { url: string, altText: string | null } | null
  products: {
    id: string
    handle: string
    title: string
    image: { url: string, altText: string | null } | null
    price: Money
  }[]
  productsTruncated: boolean
  gbp: boolean
}

function optionValue(options: { name: string, value: string }[], pattern: RegExp): string | null {
  return options.find(option => pattern.test(option.name))?.value ?? null
}

function allGbp(amounts: Money[]): boolean {
  return amounts.length > 0 && amounts.every(amount => amount.currencyCode === 'GBP')
}

export function mapProduct(data: ProductQuery): CatalogueProduct | null {
  const product = data.product
  if (!product) {
    return null
  }
  const variants: CatalogueVariant[] = product.variants.nodes.map((variant: ProductVariantNode) => ({
    id: variant.id,
    title: variant.title,
    sku: variant.sku,
    availableForSale: variant.availableForSale,
    quantityAvailable: variant.quantityAvailable,
    selectedOptions: variant.selectedOptions,
    shade: optionValue(variant.selectedOptions, SHADE_OPTION),
    length: optionValue(variant.selectedOptions, LENGTH_OPTION),
    price: variant.price,
    image: variant.image,
  }))
  const images = [product.featuredImage, ...variants.map(variant => variant.image)]
    .filter((image): image is ShopifyImage => image !== null)
    .filter((image, index, all) => all.findIndex(item => item.url === image.url) === index)
  const shadeOption = product.options.find(option => SHADE_OPTION.test(option.name))
  const lengthOption = product.options.find(option => LENGTH_OPTION.test(option.name))
  const prices = [product.priceRange.minVariantPrice, ...variants.map(variant => variant.price)]
  return {
    id: product.id,
    handle: product.handle,
    title: product.title,
    description: product.description,
    options: product.options,
    shadeValues: shadeOption?.values ?? [],
    lengthValues: lengthOption?.values ?? [],
    variants,
    variantsTruncated: product.variants.pageInfo.hasNextPage,
    metafields: product.metafields.filter((field): field is Metafield => field !== null && field.value !== ''),
    images,
    gbp: allGbp(prices),
  }
}

export function mapCollection(data: CollectionQuery): CatalogueCollection | null {
  const collection = data.collection
  if (!collection) {
    return null
  }
  const products = collection.products.nodes.map(product => ({
    id: product.id,
    handle: product.handle,
    title: product.title,
    image: product.featuredImage,
    price: product.priceRange.minVariantPrice,
  }))
  return {
    id: collection.id,
    handle: collection.handle,
    title: collection.title,
    description: collection.description,
    image: collection.image,
    products,
    productsTruncated: collection.products.pageInfo.hasNextPage,
    gbp: allGbp(products.map(product => product.price)),
  }
}

export function parseMetafieldIdentifiers(value: string | undefined): { namespace: string, key: string }[] {
  if (!value?.trim()) {
    return []
  }
  return value.split(',').flatMap((item) => {
    const [namespace, key] = item.trim().split('.')
    if (!namespace || !key) {
      return []
    }
    return [{ namespace, key }]
  })
}
