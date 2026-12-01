const PACK_GRAMS = /^(\d+) g per pack$/

/** Reads the whole-gram pack weight from the storefront display string. */
export function gramsPerPack(label: string | null): number | null {
  const match = PACK_GRAMS.exec(label ?? '')
  if (!match) {
    return null
  }
  const grams = Number(match[1])
  return grams > 0 ? grams : null
}

/** Combines equal packs. It does not convert units or estimate a partial pack. */
export function combinedGrams(grams: number, quantity: number): number | null {
  if (!Number.isInteger(grams) || grams <= 0 || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    return null
  }
  const total = grams * quantity
  return Number.isSafeInteger(total) ? total : null
}
