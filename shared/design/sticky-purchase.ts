export interface StickyPurchaseState {
  narrow: boolean
  buttonTop: number | null
  buttonBottom: number | null
  footerTop: number | null
  viewportHeight: number
  lightboxOpen: boolean
  navigationOpen: boolean
  drawerOpen: boolean
}

/** The mobile purchase bar is present only in the gap after the main button has left the top and before the footer arrives. */
export function stickyPurchaseVisible(state: StickyPurchaseState): boolean {
  if (!state.narrow || state.lightboxOpen || state.navigationOpen || state.drawerOpen || state.viewportHeight <= 0) {
    return false
  }
  if (state.buttonTop === null || state.buttonBottom === null) {
    return false
  }
  const buttonVisible = state.buttonBottom > 0 && state.buttonTop < state.viewportHeight
  const buttonAbove = state.buttonBottom <= 0
  const footerVisible = state.footerTop !== null && state.footerTop < state.viewportHeight
  return buttonAbove && !buttonVisible && !footerVisible
}
