import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { canonicalHref, canonicalOrigin, indexingAllowed, ROBOTS_DENIED } from '../../shared/seo/indexing'

describe('search indexing', () => {
  it('keeps UAT non-indexable even when the live switch is on', () => {
    expect(ROBOTS_DENIED).toBe('noindex, nofollow, noarchive')
    expect(indexingAllowed({ environment: 'uat', siteUrl: 'https://uat.ikonahair.com', indexLive: 'true' })).toBe(false)
    expect(indexingAllowed({
      environment: 'live',
      host: 'uat.ikonahair.com',
      siteUrl: 'https://ikonahair.com',
      indexLive: 'true',
    })).toBe(false)
    expect(indexingAllowed({
      environment: 'live',
      forwardedHost: 'uat.ikonahair.com',
      siteUrl: 'https://ikonahair.com',
      indexLive: 'true',
    })).toBe(false)
    expect(indexingAllowed({ environment: 'live', siteUrl: 'https://ikonahair.com', indexLive: 'true' })).toBe(true)
    expect(indexingAllowed({ environment: 'live', siteUrl: 'https://ikonahair.com' })).toBe(false)
    expect(indexingAllowed({ environment: 'live', siteUrl: 'https://ikonahair.com', indexLive: 'false' })).toBe(false)
    expect(indexingAllowed({})).toBe(false)
    expect(indexingAllowed({ environment: 'local', indexLive: 'true', siteUrl: 'https://ikonahair.com' })).toBe(false)
  })

  it('does not put the UAT hostname in a canonical URL', () => {
    expect(canonicalOrigin('https://uat.ikonahair.com')).toBeNull()
    expect(canonicalHref('https://uat.ikonahair.com', '/about')).toBeNull()
    expect(canonicalHref('https://ikonahair.com', '/about')).toBe('https://ikonahair.com/about')
    expect(canonicalOrigin('http://127.0.0.1:3000')).toBe('http://127.0.0.1:3000')
  })

  it('disallows every crawler and names no sitemap', () => {
    const robots = readFileSync('public/robots.txt', 'utf8')
    expect(robots).toContain('User-agent: *')
    expect(robots).toContain('Disallow: /')
    expect(robots.toLowerCase()).not.toContain('sitemap')
    const policy = readFileSync('server/plugins/z-cache-policy.ts', 'utf8')
    expect(policy).toContain('indexingAllowed')
    expect(policy).toContain('ROBOTS_DENIED')
  })
})
