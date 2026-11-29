/** The design showcase exists only in the Nuxt development server. */
export function designShowcaseEnabled(dev: boolean): boolean {
  return dev === true
}
