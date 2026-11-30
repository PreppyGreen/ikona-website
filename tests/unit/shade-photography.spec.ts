import { existsSync, readFileSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { shadePhotographs } from '../../shared/content/shade-photography'

const catalogue = JSON.parse(readFileSync('config/catalogue/shades.json', 'utf8')) as {
  shades: { handle: string, code: string, name: string, displayOrder: number }[]
}
const manifest = JSON.parse(readFileSync('config/shades/imagery.json', 'utf8')) as {
  provisional: boolean
  shopifyUpload: boolean
  master: { width: number, height: number, directory: string }
  derivatives: { width: number, suffix: string }[]
  shades: { handle: string, file: string, master: string }[]
}

describe('shade photography', () => {
  it('joins the catalogue shades to provisional photographs without a second product record', () => {
    expect(manifest.provisional).toBe(true)
    expect(manifest.shopifyUpload).toBe(false)
    expect(shadePhotographs.map(shade => shade.handle)).toEqual(
      catalogue.shades.slice().sort((left, right) => left.displayOrder - right.displayOrder).map(shade => shade.handle),
    )
    for (const shade of shadePhotographs) {
      const record = catalogue.shades.find(item => item.handle === shade.handle)
      expect(shade.name).toBe(record?.name)
      expect(shade.code).toBe(record?.code)
      expect(shade.alt).toContain('Not a commercial colour reference.')
    }
    const source = readFileSync('config/shades/imagery.json', 'utf8')
    expect(source).not.toContain('"name"')
    expect(source).not.toContain('"price"')
  })

  it('keeps masters and website derivatives beside the Shopify upload', () => {
    for (const asset of manifest.shades) {
      expect(existsSync(`${manifest.master.directory}/${asset.master}`), asset.master).toBe(true)
      for (const derivative of manifest.derivatives) {
        const file = `public/images/shades/${asset.file}${derivative.suffix}.webp`
        expect(existsSync(file), file).toBe(true)
        expect(statSync(file).size, file).toBeLessThan(100 * 1024)
      }
      const master = readFileSync(`${manifest.master.directory}/${asset.master}`)
      expect(master.subarray(12, 16).toString()).toBe('IHDR')
      expect(master.readUInt32BE(16)).toBe(manifest.master.width)
      expect(master.readUInt32BE(20)).toBe(manifest.master.height)
    }
    const uploader = readFileSync('scripts/provision-shopify-imagery.ts', 'utf8')
    expect(uploader).not.toContain('config/shades')
    expect(uploader).not.toContain('public/images/shades')
  })
})