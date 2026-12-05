import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const homepageFiles = [
  'app/pages/index.vue',
  'app/components/SiteHeader.vue',
  'app/components/SiteFooter.vue',
  ...readdirSync('app/components/home').filter(file => file.endsWith('.vue')).map(file => `app/components/home/${file}`),
  'shared/content/homepage.ts',
  'shared/content/footer.ts',
]

const forbidden = [
  'ethical sourcing',
  'ethically sourced',
  'remy',
  'free delivery',
  '14-day',
  '12 months',
  'salon-quality',
]

describe('homepage', () => {
  it('does not link to unpublished routes or publish unapproved claims', () => {
    for (const file of homepageFiles) {
      const source = readFileSync(file, 'utf8').toLowerCase()
      expect(source, file).not.toMatch(/href=["']\/basket/)
      if (file === 'app/components/SiteHeader.vue') {
        expect(source, file).toMatch(/href: '\/shade-match', label: 'shade match'/)
      }
      else if (file === 'shared/content/footer.ts') {
        expect(source, file).toMatch(/label: 'shade match', href: '\/shade-match'/)
      }
      else {
        expect(source, file).not.toMatch(/href=["']\/shade-match/)
      }
      expect(source, file).not.toMatch(/href=["']\/products\//)
      expect(source, file).not.toContain('shopify')
      for (const phrase of forbidden) {
        expect(source, `${file} contains ${phrase}`).not.toContain(phrase)
      }
    }
  })

  it('previews collections without linking to an unpublished collection', () => {
    const section = readFileSync('app/components/home/HomeCollections.vue', 'utf8')
    const card = readFileSync('app/components/ui/IkonaCollectionCard.vue', 'utf8')
    expect(section).toContain('IkonaCollectionCard')
    expect(section).toContain(':href="collection.href"')
    expect(readFileSync('shared/content/homepage.ts', 'utf8')).toContain("href: '/collections/genius-wefts'")
    expect(card).toContain('View collection')
    expect(card).toContain("props.href ? 'a' : 'div'")
    expect(card).not.toMatch(/href="\//)
  })

  it('keeps pack weights and shade codes off the homepage cards', () => {
    const collections = readFileSync('app/components/home/HomeCollections.vue', 'utf8')
    const shades = readFileSync('app/components/home/HomeShadeMatch.vue', 'utf8')
    const copy = readFileSync('shared/content/homepage.ts', 'utf8')
    expect(collections).not.toContain('Pack weight')
    expect(copy).not.toContain('Pack weight')
    expect(shades).not.toContain('{{ shade.id }}')
    expect(shades).not.toContain('shade.code')
    expect(copy).toContain('Find your shade')
    expect(shades).toContain('href="/colour-guide"')
    expect(shades).not.toContain('/shade-match')
    expect(shades).toContain('grid-cols-2')
    expect(shades).toContain('min-[24rem]:grid-cols-3')
    expect(shades).toContain('lg:grid-cols-6')
    expect(shades).toContain('aspect-[3/4]')
    expect(shades).toContain('lg:aspect-[2/3]')
    expect(shades).toContain('object-cover')
    expect(shades).toContain('ikona-shade-name')
    expect(shades).not.toContain('rounded')
  })

  it('positions the difference section without a development note or an unpublished route', () => {
    const copy = readFileSync('shared/content/homepage.ts', 'utf8')
    const section = readFileSync('app/components/home/HomeDifference.vue', 'utf8')
    expect(copy).toContain('Our philosophy')
    expect(copy).toContain('Exceptional hair. Effortless confidence.')
    expect(copy).toContain('Premium quality')
    expect(copy).toContain('Seamless beauty')
    expect(copy).toContain('Professional expertise')
    expect(copy).toContain('Discover our story')
    expect(copy).not.toContain('Professional access stays separate')
    expect(copy).not.toContain('A separate path')
    expect(section).toContain('href="/about"')
    expect(section).toContain('href="/hair-quality"')
    expect(section).toContain('bg-ivory')
  })

  it('keeps the homepage professional section to one action', () => {
    const section = readFileSync('app/components/home/HomeProfessional.vue', 'utf8')
    const copy = readFileSync('shared/content/homepage.ts', 'utf8')
    expect(section).toContain('homepage.applyAction')
    expect(section).toContain('href="/professionals"')
    expect(copy).toContain("applyAction: 'Professional access'")
    expect(section).toContain('variant="champagne"')
    expect(section).toContain('aspect-[16/9]')
    expect(section).toContain('md:aspect-[4/3]')
    expect(section).toContain('ikona-professional')
    expect(section).toContain('lg:grid-cols-2')
    expect(section).not.toContain('Continue shopping')
    expect(section).not.toContain('variant="inverse"')
    expect(copy).not.toContain('Continue shopping')
  })

  it('previews the journal without linking to an unpublished article', () => {
    const copy = readFileSync('shared/content/homepage.ts', 'utf8')
    const section = readFileSync('app/components/home/HomeJournal.vue', 'utf8')
    const card = readFileSync('app/components/ui/IkonaArticleCard.vue', 'utf8')
    expect(copy).toContain('Expert advice, beauty inspiration and the art of exceptional hair.')
    expect(copy).toContain('Extension guides')
    expect(copy).toContain('Shade matching')
    expect(copy).toContain('Haircare')
    expect(copy).toContain('Discover the different extension methods and find the right fit for your hair and lifestyle.')
    expect(copy).not.toContain('Proposed articles')
    expect(section).toContain('href="/journal"')
    expect(section).toContain("methods: '/journal/choosing-a-method'")
    expect(card).not.toMatch(/href="\/journal/)
    const css = readFileSync('app/assets/css/main.css', 'utf8')
    expect(css).toContain('scale(1.035)')
    expect(css).toContain('translateX(4px)')
    expect(css).toContain('prefers-reduced-motion: reduce')
  })

  it('keeps the approved hero and a non-submitting newsletter', () => {
    const hero = readFileSync('app/components/home/HomeHero.vue', 'utf8')
    const heading = readFileSync('app/components/ui/IkonaHeroHeading.vue', 'utf8')
    const newsletter = readFileSync('app/components/home/HomeNewsletter.vue', 'utf8')
    expect(hero).toContain('IkonaHeroHeading')
    expect(hero).toContain('ikona-hero-intro')
    expect(heading).toContain('Where hair ')
    expect(heading).toContain('iconic.')
    expect(newsletter).toContain('@submit.prevent')
    expect(newsletter).not.toContain('action=')
  })

  it('keeps homepage photography out of the Shopify catalogue upload', () => {
    const manifest = JSON.parse(readFileSync('config/homepage/imagery.json', 'utf8')) as {
      provisional: boolean
      assets: { file: string }[]
    }
    expect(manifest.provisional).toBe(true)
    for (const asset of manifest.assets) {
      expect(existsSync(`config/homepage/imagery/${asset.file}`), asset.file).toBe(true)
    }
    const uploader = readFileSync('scripts/provision-shopify-imagery.ts', 'utf8')
    expect(uploader).not.toContain('config/homepage')
  })
})
