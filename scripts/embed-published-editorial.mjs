import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

export function embedPublishedEditorial() {
  const directory = join(root, 'content/editorial/published')
  const files = readdirSync(directory).filter(name => name.endsWith('.md')).sort()
  const entries = files.map((name) => {
    const slug = name.slice(0, -'.md'.length)
    const source = readFileSync(join(directory, name), 'utf8')
    return `  ${JSON.stringify(slug)}: ${JSON.stringify(source)},`
  })
  const output = `// Generated from content/editorial/published by scripts/embed-published-editorial.mjs.\nexport const publishedSources: Record<string, string> = {\n${entries.join('\n')}\n}\n`
  const target = join(root, 'shared/editorial/published-sources.ts')
  const current = existsSync(target) ? readFileSync(target, 'utf8') : ''
  if (current !== output) {
    writeFileSync(target, output)
  }
}

embedPublishedEditorial()
