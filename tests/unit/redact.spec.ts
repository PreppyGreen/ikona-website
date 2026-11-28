import { describe, expect, it } from 'vitest'
import { redact } from '../../shared/logging/redact'
import { buildHealthBody } from '../../shared/health/body'
import { readFileSync } from 'node:fs'

describe('logging and health', () => {
  it('redacts secrets and leaves ordinary fields', () => {
    expect(redact({ path: '/api/health', originSecret: 'hidden', cookie: 'a=b' })).toEqual({
      path: '/api/health',
      originSecret: '[redacted]',
      cookie: '[redacted]',
    })
  })

  it('returns a health body with no configuration', () => {
    expect(buildHealthBody()).toEqual({ status: 'ok' })
  })

  it('keeps the provisional palette tokens', () => {
    const css = readFileSync('app/assets/css/main.css', 'utf8')
    expect(css).toContain('#400d18')
    expect(css).toContain('#28080e')
    expect(css).toContain('#e3c99b')
    expect(css).toContain('#faf7f2')
    expect(css).toContain('#726762')
  })
})
