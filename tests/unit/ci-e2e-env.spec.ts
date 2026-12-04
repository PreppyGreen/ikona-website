import { describe, expect, it } from 'vitest'
import { envAssignmentPresent } from '../e2e/ci-env'

describe('CI environment detection', () => {
  it('treats a missing or empty assignment as absent', () => {
    expect(envAssignmentPresent('OTHER=value\n', 'NUXT_SHOPIFY_STORE_DOMAIN')).toBe(false)
    expect(envAssignmentPresent('NUXT_SHOPIFY_STORE_DOMAIN=\n', 'NUXT_SHOPIFY_STORE_DOMAIN')).toBe(false)
    expect(envAssignmentPresent('NUXT_SHOPIFY_STORE_DOMAIN=""\n', 'NUXT_SHOPIFY_STORE_DOMAIN')).toBe(false)
  })

  it('treats a non-empty assignment as present', () => {
    expect(envAssignmentPresent('NUXT_EDITORIAL_EDITORS=editor@example.com\n', 'NUXT_EDITORIAL_EDITORS')).toBe(true)
  })
})
