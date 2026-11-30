import catalogue from '../../config/catalogue/shades.json'
import manifest from '../../config/shades/imagery.json'

interface CatalogueShade {
  code: string
  name: string
  handle: string
  displayOrder: number
}

interface ShadeAsset {
  handle: string
  file: string
  master: string
}

interface ShadeManifest {
  notice: string
  derivatives: { width: number, height: number, suffix: string }[]
  shades: ShadeAsset[]
}

const catalogueShades = (catalogue as { shades: CatalogueShade[] }).shades
const shadeManifest = manifest as ShadeManifest

export interface ShadePhotograph {
  handle: string
  code: string
  name: string
  displayOrder: number
  alt: string
  src: string
  srcset: string
  swatchSrc: string
  width: number
  height: number
}

function photograph(shade: CatalogueShade, asset: ShadeAsset): ShadePhotograph {
  const largest = shadeManifest.derivatives.reduce((current, item) => item.width > current.width ? item : current)
  const smallest = shadeManifest.derivatives.reduce((current, item) => item.width < current.width ? item : current)
  return {
    handle: shade.handle,
    code: shade.code,
    name: shade.name,
    displayOrder: shade.displayOrder,
    alt: `Provisional shade photograph of ${shade.name}. Not a commercial colour reference.`,
    src: `/images/shades/${asset.file}${largest.suffix}.webp`,
    srcset: shadeManifest.derivatives
      .map(item => `/images/shades/${asset.file}${item.suffix}.webp ${item.width}w`)
      .join(', '),
    swatchSrc: `/images/shades/${asset.file}${smallest.suffix}.webp`,
    width: largest.width,
    height: largest.height,
  }
}

export const shadePhotographs: ShadePhotograph[] = catalogueShades
  .slice()
  .sort((left, right) => left.displayOrder - right.displayOrder)
  .map((shade) => {
    const asset = shadeManifest.shades.find(item => item.handle === shade.handle)
    if (!asset) {
      throw new Error(`Missing shade photograph for ${shade.handle}`)
    }
    return photograph(shade, asset)
  })

export function shadePhotographByCode(code: string): ShadePhotograph | undefined {
  return shadePhotographs.find(shade => shade.code === code)
}
