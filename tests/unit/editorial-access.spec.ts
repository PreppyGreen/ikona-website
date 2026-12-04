import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { editorialAccessOpen, editorialEditors, publicationTarget, studioContentAllowed, studioModuleEnabled } from '../../shared/editorial/access'
import { issueEditorialSession, readEditorialSession } from '../../server/utils/editorial-session'
import { parseEditorialPreview } from '../../shared/editorial/preview'

const key = 'local-editorial-session-key-32-characters'

describe('editorial access', () => {
  it('stays closed without a local allow-list and rejects paths outside editorial content', () => {
    expect(editorialEditors(' Editor@Example.com, not-an-email ')).toEqual(['editor@example.com'])
    expect(editorialAccessOpen('local', [])).toBe(false)
    expect(editorialAccessOpen('live', ['editor@example.com'])).toBe(false)
    expect(editorialAccessOpen('uat', ['editor@example.com'])).toBe(false)
    expect(editorialAccessOpen('production', ['editor@example.com'])).toBe(false)
    expect(editorialAccessOpen('local', ['editor@example.com'])).toBe(true)
    expect(studioModuleEnabled(false, undefined, '')).toBe(false)
    expect(studioModuleEnabled(false, 'uat', 'editor@example.com')).toBe(false)
    expect(studioModuleEnabled(true, 'local', 'editor@example.com')).toBe(false)
    expect(studioModuleEnabled(false, 'local', 'editor@example.com')).toBe(true)
    expect(studioContentAllowed('editorial/private/workflow-test.md')).toBe(true)
    expect(studioContentAllowed('editorial/published/workflow-test.md')).toBe(false)
    expect(studioContentAllowed('editorial/workflow-test.md')).toBe(false)
    expect(studioContentAllowed('editorial/private/')).toBe(false)
    expect(studioContentAllowed('../nuxt.config.ts')).toBe(false)
    expect(studioContentAllowed('editorial/private/../../server/api/health.get.ts')).toBe(false)
    expect(studioContentAllowed('shared/shopify/professional-access.ts')).toBe(false)
    expect(publicationTarget('draft', 'workflow-test')).toBeNull()
    expect(publicationTarget('approved', 'workflow-test')).toBe('content/editorial/published/workflow-test.md')
  })

  it('signs an editor session and reads only an unpublished preview', () => {
    const token = issueEditorialSession('editor@example.com', key, 1_000)
    expect(readEditorialSession(token ?? '', key, 1_000)).toBe('editor@example.com')
    expect(readEditorialSession(token ?? '', key, 1_000 + 60 * 60 * 8 * 1000)).toBeNull()
    expect(readEditorialSession('editor@example.com.9999999999.forged', key, 1_000)).toBeNull()
    const preview = parseEditorialPreview('---\ntitle: Editorial workflow test\ndescription: Technical test record.\nstatus: draft\ndraft: true\n---\n\nThis editorial test sentence is unpublished.\n')
    expect(preview?.status).toBe('draft')
    expect(preview?.body).toContain('unpublished')
    const unsafe = parseEditorialPreview('---\ntitle: Editorial workflow test\ndescription: Technical test record.\nstatus: draft\ndraft: true\n---\n\n<script>alert(1)</script>\n[link](https://example.com)\n')
    expect(unsafe?.body).toBe('<script>alert(1)</script>\n[link](https://example.com)')
    const previewPage = readFileSync(new URL('../../app/pages/preview/editorial/[slug].vue', import.meta.url), 'utf8')
    expect(previewPage).not.toContain('v-html')
    expect(parseEditorialPreview('---\ntitle: Visible\ndescription: Public.\nstatus: published\ndraft: false\n---\n\nPublic.\n')).toBeNull()
  })
})
