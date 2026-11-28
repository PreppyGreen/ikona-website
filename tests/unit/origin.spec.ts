import { describe, expect, it } from 'vitest'
import { isTrustedOrigin } from '../../shared/security/origin'

describe('origin secret rotation', () => {
  it('allows every request when verification is off', () => {
    expect(isTrustedOrigin({ verify: false, provided: '', current: '' })).toBe(true)
  })

  it('fails closed when verification is on and the secret is missing', () => {
    expect(isTrustedOrigin({ verify: true, provided: 'a', current: '' })).toBe(false)
    expect(isTrustedOrigin({ verify: true, provided: '', current: 'a' })).toBe(false)
  })

  it('accepts the current secret and the previous secret during rotation', () => {
    expect(isTrustedOrigin({ verify: true, provided: 'next', current: 'next', previous: 'old' })).toBe(true)
    expect(isTrustedOrigin({ verify: true, provided: 'old', current: 'next', previous: 'old' })).toBe(true)
    expect(isTrustedOrigin({ verify: true, provided: 'other', current: 'next', previous: 'old' })).toBe(false)
  })
})
