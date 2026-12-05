import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('content compatibility', () => {
  it('keeps unpublished editorial files out of the public collection and production probe', () => {
    const config = readFileSync('content.config.ts', 'utf8')
    const route = readFileSync('server/api/content/compatibility.get.ts', 'utf8')
    const draft = readFileSync('content/editorial/published/held.md', 'utf8')
    const fixture = readFileSync('content/editorial/published/compatibility.md', 'utf8')
    expect(config).toContain("include: 'editorial/published/**/*.md'")
    expect(config).toContain("exclude: ['editorial/draft/**', 'editorial/private/**']")
    expect(config).toContain("process.env.NODE_ENV !== 'production'")
    expect(config).toContain("exclude: ['editorial/draft/**']")
    expect(route).toContain("new Set(['production', 'live', 'uat'])")
    expect(route).toContain("where('draft', '=', false)")
    expect(route).toContain('private, no-store')
    expect(draft).toContain('draft: false')
    expect(draft).toContain('This draft sentence is private to the repository.')
    expect(fixture).toContain('draft: false')
    expect(fixture).toContain('This compatibility record is a technical fixture.')
  })
})
