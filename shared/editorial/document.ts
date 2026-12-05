import { editorialStatus, type EditorialStatus } from './access'
import { collectionPages, isCollectionHandle, isProductHandle, productPages } from '../content/shop'

export const EDITORIAL_KINDS = ['page', 'guide', 'article', 'category', 'faq', 'landing'] as const
export type EditorialKind = typeof EDITORIAL_KINDS[number]
export const EDITORIAL_FRAMES = ['methods', 'methods-hero', 'choosing-hero', 'shade', 'shade-hero', 'care', 'salon', 'story', 'belief', 'luxury', 'lengths', 'wheel', 'weft', 'weft-detail', 'weft-texture', 'nano', 'nano-detail', 'nano-texture', 'tape', 'tape-detail', 'tape-texture', 'blonde', 'brunette', 'wave', 'portrait'] as const
export type EditorialFrame = typeof EDITORIAL_FRAMES[number]

const SAFE_PATH = /^\/(?!\/)[a-z0-9/_-]*$/
const SAFE_DATE = /^\d{4}-\d{2}-\d{2}$/
const PUBLISHED_LINKS = new Set([
  '/',
  '/shop',
  '/basket',
  '/collections/hair-extensions',
  '/collections/genius-wefts',
  '/collections/nano-extensions',
  '/collections/invisi-tapes',
  '/products/genius-weft',
  '/products/nano-extensions',
  '/products/invisi-tapes',
  '/professionals',
  '/professionals/apply',
  '/account/login',
  '/account',
  '/about',
  '/hair-quality',
  '/guides/methods',
  '/length-guide',
  '/colour-guide',
  '/haircare-guide',
  '/faq',
  '/delivery-returns',
  '/contact',
  '/privacy-policy',
  '/terms',
  '/cookie-policy',
  '/journal',
  '/journal/choosing-a-method',
  '/journal/finding-your-shade',
])

export interface EditorialPart {
  type: 'text' | 'link'
  text: string
  href?: string
}

export interface EditorialBlock {
  type: 'heading' | 'paragraph' | 'list' | 'steps' | 'table' | 'figure' | 'lengths' | 'split' | 'bleed' | 'quote' | 'method' | 'benefit' | 'process' | 'closing' | 'shades' | 'stone' | 'products'
  note?: boolean
  level?: 2 | 3 | 4
  id?: string
  parts?: EditorialPart[]
  items?: EditorialPart[][]
  headers?: string[]
  rows?: string[][]
  frame?: EditorialFrame
  caption?: string
  heading?: string
  kicker?: string
  body?: string
  action?: string
  href?: string
  secondary?: string
  secondaryHref?: string
  specs?: string[]
  process?: { title: string, body: string }[]
  lengths?: { inches: string, title: string, meta: string, body: string, image?: EditorialFrame }[]
  products?: { title: string, href: string, frame?: EditorialFrame }[]
  notice?: string
}

export interface EditorialGroup {
  title: string
  items: { question: string, answer: string }[]
}

export interface EditorialDocument {
  kind: EditorialKind
  title: string
  slug: string
  description: string
  introduction: string
  status: EditorialStatus
  seoTitle: string
  seoDescription: string
  hero: EditorialFrame | null
  heroAlt: string
  ogFrame: EditorialFrame | null
  category: string
  categories: string[]
  showContents: boolean
  relatedArticles: string[]
  relatedGuides: string[]
  relatedProducts: string[]
  relatedCollections: string[]
  gallery: EditorialFrame[]
  splitFrame: EditorialFrame | null
  splitHeading: string
  splitBody: string
  actionLabel: string
  actionHref: string
  ctaHeading: string
  ctaBody: string
  secondaryLabel: string
  secondaryHref: string
  heroPosition: 'center' | 'top' | 'bottom' | 'left' | 'right'
  discoveryHeading: string
  discoveryIntro: string
  crumb: string
  headerActions: boolean
  questions: { question: string, answer: string }[]
  groups: EditorialGroup[]
  publishedAt: string
  updatedAt: string
  blocks: EditorialBlock[]
}

function fieldMap(source: string): { fields: Map<string, string>, body: string } | null {
  if (!source.startsWith('---\n')) {
    return null
  }
  const end = source.indexOf('\n---\n', 4)
  if (end < 0) {
    return null
  }
  const fields = new Map<string, string>()
  for (const line of source.slice(4, end).split('\n')) {
    if (!line.trim() || line.startsWith(' ') || line.startsWith('-')) {
      continue
    }
    const separator = line.indexOf(':')
    if (separator < 1) {
      continue
    }
    fields.set(line.slice(0, separator).trim(), line.slice(separator + 1).trim().replace(/^["']|["']$/g, ''))
  }
  return { fields, body: source.slice(end + 5).trim() }
}

function kindOf(value: string | undefined): EditorialKind | null {
  return EDITORIAL_KINDS.find(kind => kind === value) ?? null
}

function frameOf(value: string | undefined): EditorialFrame | null {
  return EDITORIAL_FRAMES.find(frame => frame === value) ?? null
}

export function editorialHref(value: string): string | null {
  const href = value.trim()
  if (href.startsWith('javascript:') || href.startsWith('data:') || href.includes('\\')) {
    return null
  }
  if (href === '/#shade-match') {
    return href
  }
  if (/^editorial:[a-z0-9-]+$/.test(href)) {
    return href
  }
  if (SAFE_PATH.test(href) && PUBLISHED_LINKS.has(href)) {
    return href
  }
  if (/^https:\/\/[a-z0-9.-]+(?:\/[a-z0-9._~:/?#\]@!$&'()*+,;=%-]*)?$/i.test(href)) {
    return href
  }
  return null
}

function listOf(value: string | undefined, limit: number): string[] {
  if (!value) {
    return []
  }
  return value.split(',').map(item => item.trim().toLowerCase()).filter(Boolean).slice(0, limit)
}

function partsFrom(text: string): EditorialPart[] {
  const parts: EditorialPart[] = []
  const pattern = /\[([^\]\n]+)\]\(([^)\s]+)\)/g
  let cursor = 0
  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0
    if (index > cursor) {
      parts.push({ type: 'text', text: text.slice(cursor, index) })
    }
    const href = editorialHref(match[2] ?? '')
    parts.push(href
      ? { type: 'link', text: match[1] ?? '', href }
      : { type: 'text', text: match[1] ?? '' })
    cursor = index + match[0].length
  }
  if (cursor < text.length) {
    parts.push({ type: 'text', text: text.slice(cursor) })
  }
  return parts.filter(part => part.text.length > 0)
}

export function catalogueName(handle: string) {
  if (handle === 'genius-weft') {
    return 'Genius Weft'
  }
  if (isProductHandle(handle)) {
    return productPages[handle].collectionTitle
  }
  if (isCollectionHandle(handle)) {
    return collectionPages[handle].title
  }
  return ''
}

function headingId(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function plainText(parts: EditorialPart[] | undefined) {
  return (parts ?? []).map(part => part.text).join('')
}

export function readingMinutes(blocks: readonly EditorialBlock[]) {
  const words = blocks.flatMap((block) => {
    if (block.type === 'table') {
      return [...(block.headers ?? []), ...(block.rows ?? []).flat()]
    }
    if (block.type === 'figure') {
      return [block.caption ?? '']
    }
    if (block.items) {
      return block.items.flat().map(part => part.text)
    }
    return [plainText(block.parts), block.body ?? '', block.heading ?? '', block.kicker ?? '']
  }).join(' ').split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 200))
}

const HERO_POSITIONS = new Set(['center', 'top', 'bottom', 'left', 'right'])
const FENCE = /^:::(note|method|split|bleed|quote|benefit|process|closing|shades|lengths|stone|products)(?:\s+([a-z0-9-]+))?$/

function fenceBlock(kind: string, frameName: string | undefined, lines: string[]): EditorialBlock | null {
  const fields = new Map<string, string>()
  const specs: string[] = []
  const process: { title: string, body: string }[] = []
  const lengths: EditorialBlock['lengths'] = []
  const products: NonNullable<EditorialBlock['products']> = []
  let notice = ''
  const prose: string[] = []
  for (const line of lines) {
    if (!line) {
      continue
    }
    if (line.includes('<') || line.includes('>')) {
      continue
    }
    const spec = /^spec:\s*(.+)$/.exec(line)
    if (spec?.[1]) {
      specs.push(spec[1].trim())
      continue
    }
    const named = /^([A-Za-z0-9][\w-]*):\s*(.+)$/.exec(line)
    if (named?.[1] && named[2] && kind !== 'quote') {
      const key = named[1]
      const value = named[2].trim()
      if (kind === 'process') {
        const [title, body] = value.split('|').map(part => part.trim())
        if (title && body) {
          process.push({ title, body })
        }
        continue
      }
      if (kind === 'lengths' && /^\d+$/.test(key)) {
        const [title, meta, body, image] = value.split('|').map(part => part.trim())
        const frame = image && EDITORIAL_FRAMES.includes(image as EditorialFrame) ? image as EditorialFrame : undefined
        if (title && meta && body) {
          lengths.push({ inches: key, title, meta, body, image: frame })
        }
        continue
      }
      if (kind === 'lengths' && key === 'note') {
        notice = value
        continue
      }
      if (kind === 'products' && key === 'item') {
        const [title, hrefValue, image] = value.split('|').map(part => part.trim())
        const productHref = editorialHref(hrefValue ?? '')
        const productFrame = image && EDITORIAL_FRAMES.includes(image as EditorialFrame) ? image as EditorialFrame : undefined
        if (title && productHref) {
          products.push({ title, href: productHref, frame: productFrame })
        }
        continue
      }
      fields.set(key, value)
      continue
    }
    prose.push(line)
  }
  const frame = frameName && EDITORIAL_FRAMES.includes(frameName as EditorialFrame) ? frameName as EditorialFrame : undefined
  const href = fields.get('href') ? editorialHref(fields.get('href') ?? '') ?? '' : ''
  const secondaryHref = fields.get('secondaryHref') ? editorialHref(fields.get('secondaryHref') ?? '') ?? '' : ''
  const body = fields.get('body') || prose.join(' ')
  if (kind === 'bleed') {
    return frame ? { type: 'bleed', frame } : null
  }
  if (kind === 'quote') {
    const text = body || prose.join(' ')
    return text ? { type: 'quote', body: text } : null
  }
  if (kind === 'lengths') {
    return { type: 'lengths', lengths, notice, body: fields.get('weights') ?? '' }
  }
  if (kind === 'process') {
    return process.length ? { type: 'process', process } : null
  }
  if (kind === 'products') {
    return products.length ? { type: 'products', products } : null
  }
  return {
    type: kind as EditorialBlock['type'],
    frame,
    heading: fields.get('heading') ?? '',
    kicker: fields.get('kicker') ?? '',
    body,
    action: href ? (fields.get('action') ?? '') : '',
    href,
    secondary: secondaryHref ? (fields.get('secondary') ?? '') : '',
    secondaryHref,
    specs,
  }
}

export function editorialBlocks(source: string): EditorialBlock[] {
  const blocks: EditorialBlock[] = []
  let noting = false
  let fence: { kind: string, frame?: string, lines: string[] } | null = null
  const push = (block: EditorialBlock) => {
    blocks.push(noting ? { ...block, note: true } : block)
  }
  const lines = source.split('\n')
  let paragraph: string[] = []
  let list: string[] = []
  let steps: string[] = []
  let table: string[] = []
  const safe = (value: string) => value.length > 0 && !value.includes('<') && !value.includes('>')
  const flushParagraph = () => {
    const text = paragraph.join(' ').trim()
    paragraph = []
    if (safe(text)) {
      push({ type: 'paragraph', parts: partsFrom(text) })
    }
  }
  const flushList = () => {
    if (list.length === 0) {
      return
    }
    push({
      type: 'list',
      items: list.filter(safe).map(item => partsFrom(item)),
    })
    list = []
  }
  const flushSteps = () => {
    if (steps.length === 0) {
      return
    }
    push({
      type: 'steps',
      items: steps.filter(safe).map(item => partsFrom(item)),
    })
    steps = []
  }
  const flushTable = () => {
    if (table.length === 0) {
      return
    }
    const rows = table
      .filter(line => !/^\|?\s*-+[\s|-]*$/.test(line))
      .map(line => line.replace(/^\|/, '').replace(/\|$/, '').split('|').map(cell => cell.trim()))
      .filter(row => row.every(cell => safe(cell) || cell === ''))
    table = []
    const headers = rows[0]
    if (headers && headers.length > 1) {
      push({ type: 'table', headers, rows: rows.slice(1) })
    }
  }
  const flush = () => {
    flushParagraph()
    flushList()
    flushSteps()
    flushTable()
  }
  for (const line of lines) {
    const trimmed = line.trim()
    if (fence) {
      if (trimmed === ':::') {
        const block = fenceBlock(fence.kind, fence.frame, fence.lines)
        if (block) {
          push(block)
        }
        fence = null
      }
      else if (!trimmed.includes('<') && !trimmed.includes('>')) {
        fence.lines.push(trimmed)
      }
      continue
    }
    const opened = FENCE.exec(trimmed)
    if (opened?.[1]) {
      flush()
      if (opened[1] === 'note') {
        noting = true
      }
      else {
        fence = { kind: opened[1], frame: opened[2], lines: [] }
      }
      continue
    }
    if (trimmed === ':::') {
      flush()
      noting = false
      continue
    }
    const figure = new RegExp(`^!\\[([^\\]]*)\\]\\((${EDITORIAL_FRAMES.join('|')})\\)$`).exec(trimmed)
    const heading = /^(#{2,4}) (.+)$/.exec(trimmed)
    if (figure || heading) {
      flush()
    }
    if (figure) {
      const caption = figure[1]?.trim() ?? ''
      if (safe(caption) || caption === '') {
        push({ type: 'figure', frame: figure[2] as EditorialFrame, caption })
      }
      continue
    }
    if (heading) {
      const text = heading[2]?.trim() ?? ''
      if (safe(text)) {
        const parts = partsFrom(text)
        push({ type: 'heading', level: heading[1]?.length as 2 | 3 | 4, id: headingId(plainText(parts)), parts })
      }
      continue
    }
    if (trimmed.startsWith('|')) {
      flushParagraph()
      flushList()
      flushSteps()
      table.push(trimmed)
      continue
    }
    if (trimmed.startsWith('- ')) {
      flushParagraph()
      flushSteps()
      flushTable()
      list.push(trimmed.slice(2).trim())
      continue
    }
    const step = /^\d+\. (.+)$/.exec(trimmed)
    if (step) {
      flushParagraph()
      flushList()
      flushTable()
      steps.push(step[1]?.trim() ?? '')
      continue
    }
    if (!trimmed) {
      flush()
      continue
    }
    flushList()
    flushSteps()
    flushTable()
    paragraph.push(trimmed)
  }
  if (fence) {
    const block = fenceBlock(fence.kind, fence.frame, fence.lines)
    if (block) {
      push(block)
    }
  }
  flush()
  return blocks
}

export function publicEditorialPath(kind: EditorialKind, slug: string) {
  if (kind === 'page') return `/stories/${slug}`
  if (kind === 'guide') return `/guides/${slug}`
  if (kind === 'article') return `/journal/${slug}`
  if (kind === 'category') return `/journal/category/${slug}`
  if (kind === 'faq') return slug && slug !== 'customer-care' ? `/faq/${slug}` : '/faq'
  if (kind === 'landing') return slug && slug !== 'journal' ? `/journal/landing/${slug}` : '/journal'
  return '/journal'
}

export function parseEditorialDocument(source: string, slug: string, mode: 'draft' | 'published' = 'draft'): EditorialDocument | null {
  const parsed = fieldMap(source)
  if (!parsed) {
    return null
  }
  const kind = kindOf(parsed.fields.get('kind'))
  const status = editorialStatus(parsed.fields.get('status'))
  const hero = frameOf(parsed.fields.get('hero'))
  const title = parsed.fields.get('title') ?? ''
  const description = parsed.fields.get('description') ?? ''
  const introduction = parsed.fields.get('introduction') ?? ''
  const updatedAt = parsed.fields.get('updatedAt') ?? ''
  const plain = [title, description, introduction, parsed.fields.get('seoTitle') ?? '', parsed.fields.get('seoDescription') ?? '', parsed.fields.get('heroAlt') ?? '', parsed.fields.get('category') ?? '', parsed.fields.get('crumb') ?? '', parsed.fields.get('actionLabel') ?? '', parsed.fields.get('ctaHeading') ?? '', parsed.fields.get('ctaBody') ?? '', parsed.fields.get('secondaryLabel') ?? '', parsed.fields.get('splitHeading') ?? '', parsed.fields.get('splitBody') ?? '', parsed.fields.get('discoveryHeading') ?? '', parsed.fields.get('discoveryIntro') ?? '']
  const draft = parsed.fields.get('draft')
  const modeMatches = mode === 'published'
    ? draft === 'false' && status === 'published'
    : draft === 'true'
  const heroOptional = kind === 'faq' || kind === 'category' || kind === 'landing' || slug === 'delivery-returns' || slug === 'privacy-policy' || slug === 'terms' || slug === 'cookie-policy' || slug === 'held' || slug === 'compatibility' || slug === 'workflow-test'
  if (!kind || !status || (!hero && !heroOptional) || !title || !description || !introduction || !modeMatches) {
    return null
  }
  if (plain.some(value => value.includes('<') || value.includes('>'))) {
    return null
  }
  if (parsed.fields.get('slug') !== slug || !SAFE_DATE.test(updatedAt)) {
    return null
  }
  const publishedAtField = parsed.fields.get('publishedAt') ?? ''
  if (publishedAtField && !SAFE_DATE.test(publishedAtField)) {
    return null
  }
  const publishedAt = status === 'published' ? publishedAtField : ''
  const actionHref = parsed.fields.get('actionHref') ?? ''
  const safeAction = actionHref ? editorialHref(actionHref) : ''
  if (actionHref && !safeAction) {
    return null
  }
  const secondaryHref = parsed.fields.get('secondaryHref') ?? ''
  const safeSecondary = secondaryHref ? editorialHref(secondaryHref) : ''
  if (secondaryHref && !safeSecondary) {
    return null
  }
  const heroPositionValue = parsed.fields.get('heroPosition') ?? 'center'
  const heroPosition = HERO_POSITIONS.has(heroPositionValue) ? heroPositionValue as EditorialDocument['heroPosition'] : 'center'
  const relatedProducts = listOf(parsed.fields.get('relatedProducts'), 6).filter(handle => isProductHandle(handle))
  const groups: EditorialGroup[] = []
  let group: EditorialGroup | null = null
  for (const index of [1, 2, 3, 4, 5, 6]) {
    const title = parsed.fields.get(`group${index}`) ?? ''
    if (title && !title.includes('<') && !title.includes('>')) {
      group = { title, items: [] }
      groups.push(group)
    }
    const question = parsed.fields.get(`question${index}`) ?? ''
    const answer = parsed.fields.get(`answer${index}`) ?? ''
    if (!question && !answer) {
      continue
    }
    if (!question || !answer || question.includes('<') || answer.includes('<')) {
      continue
    }
    if (!group) {
      group = { title: '', items: [] }
      groups.push(group)
    }
    group.items.push({ question, answer })
  }
  const questions = groups.flatMap(entry => entry.items)
  const gallery = listOf(parsed.fields.get('gallery'), 4).map(frameOf).filter((frame): frame is EditorialFrame => Boolean(frame))
  const blocks = editorialBlocks(parsed.body)
  return {
    kind,
    title,
    slug,
    description,
    introduction,
    status,
    seoTitle: parsed.fields.get('seoTitle') || title,
    seoDescription: parsed.fields.get('seoDescription') || description,
    hero,
    heroAlt: parsed.fields.get('heroAlt') || 'Technical fixture photograph. Not a published commercial image.',
    ogFrame: frameOf(parsed.fields.get('ogFrame')) ?? hero,
    category: parsed.fields.get('category') ?? '',
    categories: listOf(parsed.fields.get('categories'), 6),
    showContents: parsed.fields.get('contents') !== 'false',
    relatedArticles: listOf(parsed.fields.get('relatedArticles'), 9),
    relatedGuides: listOf(parsed.fields.get('relatedGuides'), 6),
    relatedProducts,
    relatedCollections: listOf(parsed.fields.get('relatedCollections'), 6).filter(handle => isCollectionHandle(handle)),
    gallery,
    splitFrame: frameOf(parsed.fields.get('splitFrame')),
    splitHeading: parsed.fields.get('splitHeading') ?? '',
    splitBody: parsed.fields.get('splitBody') ?? '',
    actionLabel: safeAction ? (parsed.fields.get('actionLabel') ?? '') : '',
    actionHref: safeAction ?? '',
    ctaHeading: parsed.fields.get('ctaHeading') ?? '',
    ctaBody: parsed.fields.get('ctaBody') ?? '',
    secondaryLabel: safeSecondary ? (parsed.fields.get('secondaryLabel') ?? '') : '',
    secondaryHref: safeSecondary ?? '',
    heroPosition,
    discoveryHeading: parsed.fields.get('discoveryHeading') ?? '',
    discoveryIntro: parsed.fields.get('discoveryIntro') ?? '',
    crumb: parsed.fields.get('crumb') ?? '',
    headerActions: parsed.fields.get('headerActions') === 'true',
    questions,
    groups,
    publishedAt,
    updatedAt,
    blocks,
  }
}
