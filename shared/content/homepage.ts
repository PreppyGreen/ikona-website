export const homepageManifest = {
  provisional: true,
  purpose: 'Proposed homepage copy for visual review. It is not an approved claim, rating, or commercial policy.',
  photography: 'config/homepage/imagery.json',
  shadePhotography: 'config/shades/imagery.json',
} as const

export const homepage = {
  announcement: 'The IKONA collection',
  heroEyebrow: 'Luxury hair extensions',
  heroIntro: 'Discover a new era of hair. Beautiful length, effortless volume and a look that\'s unmistakably yours.',
  shopAction: 'Shop the collection',
  professionalAction: 'Professional access',
  collectionsEyebrow: 'The collection',
  collectionsTitle: 'Discover the collection',
  shadeTitle: 'Find your perfect shade',
  shadeIntro: 'From rich, dimensional brunettes to luminous blondes. Explore the IKONA shade collection and discover your match.',
  shadeGuideAction: 'Find your shade',
  shadeGuideTitle: 'The shade guide is not published yet',
  shadeGuideBody: 'This page does not open a shade guide.',
  storyEyebrow: 'Our philosophy',
  storyTitle: 'The IKONA difference',
  storyIntro: 'Exceptional hair. Effortless confidence.',
  storyAction: 'Discover our story',
  storyPendingTitle: 'Our story is not published yet',
  storyPendingBody: 'This page does not open an Our Story page.',
  professionalEyebrow: 'For salons and stylists',
  professionalTitle: 'Join the IKONA professional network.',
  professionalIntro: 'Discover a dedicated professional experience, with exclusive trade pricing and access to the IKONA collection.',
  applyAction: 'Professional access',
  applyTitle: 'Applications are not open',
  applyBody: 'This page does not take an application and it does not show a trade price.',
  journalEyebrow: 'Journal',
  journalTitle: 'The IKONA Journal',
  journalIntro: 'Expert advice, beauty inspiration and the art of exceptional hair.',
  journalAction: 'Explore the journal',
  newsletterEyebrow: 'The IKONA List',
  newsletterTitle: 'Your iconic era starts here.',
  newsletterIntro: 'Be the first to discover new collections, hair inspiration and the world of IKONA.',
  newsletterConfirmation: 'Registration is not open yet. Nothing was kept.',
  newsletterAction: 'Join the list',
} as const

export const homepageCollections = [
  { id: 'genius-wefts', title: 'Genius Wefts', detail: 'Beautiful length. Statement volume.', href: '/collections/genius-wefts' },
  { id: 'nanos', title: 'Nanos', detail: 'A discreet approach to transformation.', href: '/collections/nano-extensions' },
  { id: 'invisi-tapes', title: 'Invisi Tapes', detail: 'Understated beauty. Effortless style.', href: '/collections/invisi-tapes' },
] as const

export const homepageDifferences = [
  {
    icon: 'quality',
    title: 'Premium quality',
    body: 'Beautiful hair with a focus on texture, movement and finish.',
  },
  {
    icon: 'beauty',
    title: 'Seamless beauty',
    body: 'Considered shades and specialist extension systems.',
  },
  {
    icon: 'expertise',
    title: 'Professional expertise',
    body: 'Created with salons, stylists and beautiful transformations in mind.',
  },
] as const

export const homepageJournal = [
  {
    id: 'methods',
    category: 'Extension guides',
    title: 'Wefts, nanos or tapes: which extensions are right for you?',
    description: 'Discover the different extension methods and find the right fit for your hair and lifestyle.',
  },
  {
    id: 'shade',
    category: 'Shade matching',
    title: 'Finding your perfect hair extension shade',
    description: 'Explore the art of colour matching for a beautifully natural blend.',
  },
  {
    id: 'care',
    category: 'Haircare',
    title: 'Your essential hair extension care routine',
    description: 'Everyday rituals to help keep your extensions looking and feeling beautiful.',
  },
] as const
