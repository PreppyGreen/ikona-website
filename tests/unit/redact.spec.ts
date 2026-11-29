import { describe, expect, it } from 'vitest'
import { redact } from '../../shared/logging/redact'
import { buildHealthBody } from '../../shared/health/body'
import { readFileSync } from 'node:fs'

describe('logging and health', () => {
  it('redacts secrets and leaves ordinary fields', () => {
    expect(redact({
      path: '/api/health',
      originSecret: 'hidden',
      cookie: 'a=b',
      codeVerifier: 'verifier',
      emailAddress: 'person@example.com',
      clientSecret: 'hidden-client-secret',
      accessToken: 'hidden-access-token',
      analytics_trace_id: 'trace-value',
      error_description: 'do-not-log-this',
    })).toEqual({
      path: '/api/health',
      originSecret: '[redacted]',
      cookie: '[redacted]',
      codeVerifier: '[redacted]',
      emailAddress: '[redacted]',
      clientSecret: '[redacted]',
      accessToken: '[redacted]',
      analytics_trace_id: '[redacted]',
      error_description: '[redacted]',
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
