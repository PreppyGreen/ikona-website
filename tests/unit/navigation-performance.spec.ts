import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('customer navigation', () => {
  const plugin = readFileSync('app/plugins/customer-navigation.client.ts', 'utf8')

  it('keeps account, application, and API journeys on a full document load', () => {
    expect(plugin).toContain("path.startsWith('/account')")
    expect(plugin).toContain("path.startsWith('/admin')")
    expect(plugin).toContain("path.startsWith('/api')")
    expect(plugin).toContain("path === '/professionals/apply'")
    expect(plugin).toContain('event.metaKey')
    expect(plugin).toContain('preloadRouteComponents')
    expect(plugin).toContain('runWithContext')
    expect(plugin).toContain('window.location.assign')
  })

  it('does not hide the page while the route changes', () => {
    const app = readFileSync('app/app.vue', 'utf8')
    expect(app).toContain('NuxtLoadingIndicator')
    expect(app).not.toContain('visibility: hidden')
    expect(app).not.toContain('document.body')
  })
})

describe('photograph delivery', () => {
  it('offers WebP without dropping the JPEG source', () => {
    const photograph = readFileSync('app/components/ui/IkonaPhotograph.vue', 'utf8')
    expect(photograph).toContain('type="image/webp"')
    expect(photograph).toContain(':src="src"')
    const media = readFileSync('server/api/editorial/media/[name].get.ts', 'utf8')
    expect(media).toContain('image/webp')
    expect(media).toContain('image/jpeg')
    expect(media).toContain('private, no-store')
  })
})
