import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { stickyPurchaseVisible, type StickyPurchaseState } from '../../shared/design/sticky-purchase'

const visible: StickyPurchaseState = {
  narrow: true,
  buttonTop: -80,
  buttonBottom: -20,
  footerTop: 900,
  viewportHeight: 700,
  lightboxOpen: false,
  navigationOpen: false,
  drawerOpen: false,
}

describe('mobile sticky purchase bar', () => {
  it('shows only after the main button has left the top and before the footer arrives', () => {
    expect(stickyPurchaseVisible(visible)).toBe(true)
    expect(stickyPurchaseVisible({ ...visible, buttonTop: 20, buttonBottom: 80 })).toBe(false)
    expect(stickyPurchaseVisible({ ...visible, buttonTop: 760, buttonBottom: 820 })).toBe(false)
    expect(stickyPurchaseVisible({ ...visible, footerTop: 699 })).toBe(false)
    expect(stickyPurchaseVisible({ ...visible, footerTop: 0 })).toBe(false)
    expect(stickyPurchaseVisible({ ...visible, lightboxOpen: true })).toBe(false)
    expect(stickyPurchaseVisible({ ...visible, navigationOpen: true })).toBe(false)
    expect(stickyPurchaseVisible({ ...visible, drawerOpen: true })).toBe(false)
    expect(stickyPurchaseVisible({ ...visible, narrow: false })).toBe(false)
    expect(stickyPurchaseVisible({ ...visible, buttonTop: null, buttonBottom: null })).toBe(false)
  })

  it('keeps the bar clear of the page flow and inside the safe area', () => {
    const css = readFileSync('app/assets/css/main.css', 'utf8')
    const start = css.indexOf('.ikona-product-sticky {')
    const rule = css.slice(start, css.indexOf('}', start) + 1)
    expect(rule).toContain('safe-area-inset-bottom')
    expect(rule).toContain('safe-area-inset-left')
    expect(rule).toContain('safe-area-inset-right')
    expect(css).not.toContain('body:has(.ikona-product-sticky)')
  })
})