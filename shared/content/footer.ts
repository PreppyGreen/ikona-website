export interface FooterDestination {
  label: string
  /** Published destination. Omitted when the page is not published. */
  href?: string
  /** Agreed route. Not rendered until that page exists. */
  plannedPath?: string
}

export interface FooterGroup {
  id: string
  title: string
  links: FooterDestination[]
}

export interface CompanyDetails {
  legalName: string
  registeredName: string
  jurisdiction: string
  companyNumber: string
  companiesHouseUrl: string
  /** Confirmed VAT registration number. Null until it is verified. */
  vatNumber: string | null
}

export const strapline = 'Where hair becomes iconic.'

export const company: CompanyDetails = {
  legalName: 'IKONA Hair Limited',
  registeredName: 'IKONA HAIR LIMITED',
  jurisdiction: 'Registered in England and Wales.',
  companyNumber: '17571770',
  companiesHouseUrl: 'https://find-and-update.company-information.service.gov.uk/company/17571770',
  vatNumber: null,
}

export const footerGroups: FooterGroup[] = [
  {
    id: 'shop',
    title: 'Shop',
    links: [
      { label: 'Shop all extensions', href: '/collections/hair-extensions' },
      { label: 'Genius Wefts', href: '/collections/genius-wefts' },
      { label: 'Nanos', href: '/collections/nano-extensions' },
      { label: 'Invisi Tapes', href: '/collections/invisi-tapes' },
      { label: 'Shade match', href: '/#shade-match', plannedPath: '/shade-match' },
      { label: 'Length guide', plannedPath: '/length-guide' },
    ],
  },
  {
    id: 'care',
    title: 'Customer care',
    links: [
      { label: 'Contact us', plannedPath: '/contact' },
      { label: 'Delivery & returns', plannedPath: '/delivery-returns' },
      { label: 'Frequently asked questions', plannedPath: '/faq' },
      { label: 'Hair care guide', plannedPath: '/haircare-guide' },
      { label: 'My account', plannedPath: '/account' },
    ],
  },
  {
    id: 'discover',
    title: 'Discover IKONA',
    links: [
      { label: 'Our story', href: '/#story', plannedPath: '/about' },
      { label: 'The journal', href: '/#journal', plannedPath: '/journal' },
      { label: 'Professional access', href: '/professionals' },
      { label: 'Apply for professional access', href: '/professionals' },
    ],
  },
]

export function footerHref(link: FooterDestination, openPaths: ReadonlySet<string> | null): string | undefined {
  if (openPaths && link.plannedPath && openPaths.has(link.plannedPath)) {
    return link.plannedPath
  }
  return link.href
}

export function legalHref(link: { id: string, plannedPath?: string }, openPaths: ReadonlySet<string> | null): string | undefined {
  if (!openPaths) {
    return undefined
  }
  if (link.id === 'consent') {
    return openPaths.has('/cookie-policy') ? '/cookie-policy' : undefined
  }
  return link.plannedPath && openPaths.has(link.plannedPath) ? link.plannedPath : undefined
}

export const legalLinks = [
  { id: 'privacy', label: 'Privacy policy', plannedPath: '/privacy-policy' },
  { id: 'terms', label: 'Terms & conditions', plannedPath: '/terms' },
  { id: 'cookies', label: 'Cookie policy', plannedPath: '/cookie-policy' },
  { id: 'consent', label: 'Cookie preferences' },
] as const
