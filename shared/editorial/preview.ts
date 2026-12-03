import { editorialStatus } from './access'

export interface EditorialPreview {
  title: string
  description: string
  status: string
  body: string
}

export function parseEditorialPreview(source: string): EditorialPreview | null {
  if (!source.startsWith('---\n')) {
    return null
  }
  const end = source.indexOf('\n---\n', 4)
  if (end < 0) {
    return null
  }
  const fields = new Map<string, string>()
  for (const line of source.slice(4, end).split('\n')) {
    const separator = line.indexOf(':')
    if (separator < 1) {
      continue
    }
    fields.set(line.slice(0, separator).trim(), line.slice(separator + 1).trim().replace(/^["']|["']$/g, ''))
  }
  const title = fields.get('title') ?? ''
  const description = fields.get('description') ?? ''
  const status = editorialStatus(fields.get('status'))
  if (!title || !description || !status || fields.get('draft') !== 'true') {
    return null
  }
  return {
    title,
    description,
    status,
    body: source.slice(end + 5).trim(),
  }
}
