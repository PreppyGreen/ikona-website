export const shopPage = {
  eyebrow: 'The collection',
  title: 'Discover your perfect extensions',
  intro: 'Three signature extension methods. Beautiful length, effortless volume and a look that\'s unmistakably yours.',
  allAction: 'Shop all extensions',
} as const

export const shopGuides = [
  {
    id: 'shade',
    title: 'Find your shade',
    description: 'Discover your perfect colour.',
    action: 'Explore the shade guide',
    href: '/colour-guide',
  },
  {
    id: 'length',
    title: 'Find your length',
    description: '20″, 22″ or 24″. Make it yours.',
    action: 'Explore the length guide',
    href: '/length-guide',
  },
] as const

export const shopClosing = {
  heading: 'Beautiful hair begins with the right choice.',
  body: 'Not sure which extensions are right for you? We\'re here to help.',
  methodsLabel: 'Compare extension methods',
  methodsHref: '/guides/methods',
  shadeLabel: 'Find your shade',
  shadeHref: '/colour-guide',
  careLabel: 'Hair care guide',
  careHref: '/haircare-guide',
} as const

export const shopMethods = [
  {
    handle: 'genius-wefts',
    title: 'Genius Wefts',
    intro: 'Beautiful length. Statement volume.',
    action: 'Explore Genius Wefts',
    image: 'genius-wefts',
  },
  {
    handle: 'nano-extensions',
    title: 'Nanos',
    intro: 'A discreet approach to transformation.',
    action: 'Explore Nanos',
    image: 'nanos',
  },
  {
    handle: 'invisi-tapes',
    title: 'Invisi Tapes',
    intro: 'Understated beauty. Effortless style.',
    action: 'Explore Invisi Tapes',
    image: 'invisi-tapes',
  },
] as const

export const collectionPages = {
  'hair-extensions': {
    title: 'All hair extensions',
    intro: 'Discover the IKONA collection. Three signature extension methods, each designed to bring beautiful length, volume and effortless confidence.',
    presentation: 'grid',
  },
  'genius-wefts': {
    title: 'Genius Wefts',
    intro: 'Beautiful length. Statement volume.',
    presentation: 'feature',
  },
  'nano-extensions': {
    title: 'Nanos',
    intro: 'A discreet approach to transformation.',
    presentation: 'feature',
  },
  'invisi-tapes': {
    title: 'Invisi Tapes',
    intro: 'Understated beauty. Effortless style.',
    presentation: 'feature',
  },
} as const

export type CollectionHandle = keyof typeof collectionPages

export const collectionHandles = Object.keys(collectionPages) as CollectionHandle[]

export function isCollectionHandle(handle: string): handle is CollectionHandle {
  return Object.hasOwn(collectionPages, handle)
}

export const productDescriptions: Record<string, string> = {
  'genius-weft': 'Beautiful length. Statement volume.',
  'nano-extensions': 'A discreet approach to transformation.',
  'invisi-tapes': 'Understated beauty. Effortless style.',
}

export const productPhotographs: Record<string, 'genius-wefts' | 'nanos' | 'invisi-tapes'> = {
  'genius-weft': 'genius-wefts',
  'nano-extensions': 'nanos',
  'invisi-tapes': 'invisi-tapes',
}

export const productPages = {
  'genius-weft': { collection: 'genius-wefts', collectionTitle: 'Genius Wefts' },
  'nano-extensions': { collection: 'nano-extensions', collectionTitle: 'Nanos' },
  'invisi-tapes': { collection: 'invisi-tapes', collectionTitle: 'Invisi Tapes' },
} as const

export type ProductHandle = keyof typeof productPages

export function isProductHandle(handle: string): handle is ProductHandle {
  return Object.hasOwn(productPages, handle)
}

export const productDisplayOrder = ['genius-weft', 'nano-extensions', 'invisi-tapes'] as const

export function shadeAvailabilitySummary(total: number, available: number): string {
  if (total <= 0) {
    return ''
  }
  const shades = total === 1 ? '1 shade' : `${total} shades`
  if (available <= 0) {
    return `${shades} · All currently unavailable`
  }
  if (available < total) {
    const availableLabel = available === 1 ? '1 currently available' : `${available} currently available`
    return `${shades} · ${availableLabel}`
  }
  return shades
}

export function compareProductDisplayOrder(left: string, right: string): number {
  const rank = (handle: string) => {
    const index = productDisplayOrder.indexOf(handle as typeof productDisplayOrder[number])
    return index === -1 ? productDisplayOrder.length : index
  }
  return rank(left) - rank(right)
}
