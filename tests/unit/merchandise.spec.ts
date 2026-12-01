import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { combinedGrams, gramsPerPack } from '../../shared/design/pack'
import { formatGbp, multiplyGbp } from '../../shared/design/price'

describe('merchandise amount', () => {
  it('multiplies the Shopify unit amount in pence', () => {
    expect(multiplyGbp('375.00', 1)).toBe('375.00')
    expect(multiplyGbp('375.00', 2)).toBe('750.00')
    expect(multiplyGbp('375.00', 3)).toBe('1125.00')
    expect(formatGbp('1125.00')).toBe('£1,125.00')
    expect(multiplyGbp('375.00', 1.5)).toBeNull()
    expect(multiplyGbp('375', 2)).toBeNull()
  })

  it('combines whole-gram packs without estimating a partial pack', () => {
    expect(gramsPerPack('85 g per pack')).toBe(85)
    expect(gramsPerPack('50 g per pack')).toBe(50)
    expect(combinedGrams(85, 1)).toBe(85)
    expect(combinedGrams(85, 2)).toBe(170)
    expect(combinedGrams(85, 3)).toBe(255)
    expect(gramsPerPack('about 85 grams')).toBeNull()
  })

  it('keeps the calculated total out of checkout', () => {
    const purchase = readFileSync('app/components/product/ProductPurchase.vue', 'utf8')
    expect(purchase).toContain('per pack')
    expect(purchase).toContain('Including VAT')
    expect(purchase).toContain('Sold out')
    expect(purchase).toContain('Out of stock')
    expect(purchase).not.toContain('Merchandise total')
    expect(purchase).not.toContain('Unit price')
    expect(purchase).not.toContain('checkout total')
    expect(purchase).not.toContain('checkoutUrl')
    expect(purchase).not.toContain('href="/basket"')
  })
})
