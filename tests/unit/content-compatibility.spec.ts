import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('content compatibility', () => {
  it('keeps drafts out of the public collection and the compatibility response', () => {
    const config = readFileSync('content.config.ts', 'utf8')
    const route = readFileSync('server/api/content/compatibility.get.ts', 'utf8')
    const draft = readFileSync('content/editorial/draft/held.md', 'utf8')
    const published = readFileSync('content/editorial/compatibility.md', 'utf8')
    expect(config).toContain("exclude: ['editorial/draft/**']")
    expect(route).toContain("where('draft', '=', false)")
    expect(route).toContain('private, no-store')
    expect(draft).toContain('This draft sentence is private to the repository.')
    expect(published).not.toContain('private to the repository')
    expect(published).toContain('This compatibility record is a technical fixture.')
  })
})
