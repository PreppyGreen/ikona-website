import heroDesktop from '../../../config/homepage/imagery/hero-desktop.jpg'
import heroDesktopWebp from '../../../config/homepage/imagery/hero-desktop.webp'
import heroMobile from '../../../config/homepage/imagery/hero-mobile.jpg'
import heroMobileWebp from '../../../config/homepage/imagery/hero-mobile.webp'
import collectionWefts from '../../../config/homepage/imagery/collection-wefts.jpg'
import collectionWeftsWebp from '../../../config/homepage/imagery/collection-wefts.webp'
import collectionNanos from '../../../config/homepage/imagery/collection-nanos.jpg'
import collectionNanosWebp from '../../../config/homepage/imagery/collection-nanos.webp'
import collectionTapes from '../../../config/homepage/imagery/collection-tapes.jpg'
import collectionTapesWebp from '../../../config/homepage/imagery/collection-tapes.webp'
import salon from '../../../config/homepage/imagery/salon.jpg'
import salonWebp from '../../../config/homepage/imagery/salon.webp'
import journalMethods from '../../../config/homepage/imagery/journal-shade.jpg'
import journalMethodsWebp from '../../../config/homepage/imagery/journal-shade.webp'
import journalShade from '../../../config/homepage/imagery/journal-care.jpg'
import journalShadeWebp from '../../../config/homepage/imagery/journal-care.webp'
import journalCare from '../../../config/homepage/imagery/journal-style.jpg'
import journalCareWebp from '../../../config/homepage/imagery/journal-style.webp'

export const homePhotographs = {
  hero: {
    desktop: { src: heroDesktop, webp: heroDesktopWebp, width: 1280, height: 720 },
    mobile: { src: heroMobile, webp: heroMobileWebp, width: 864, height: 1152 },
    alt: 'Development photograph. Campaign portrait with long hair on a burgundy ground. Not a commercial colour reference.',
  },
  collections: {
    'genius-wefts': {
      src: collectionWefts,
      webp: collectionWeftsWebp,
      width: 864,
      height: 1152,
      alt: 'Development photograph. Honey-blonde hair, seen from behind. Not a commercial colour reference.',
    },
    nanos: {
      src: collectionNanos,
      webp: collectionNanosWebp,
      width: 864,
      height: 1152,
      alt: 'Development photograph. Straight dark brown hair over a shoulder. Not a commercial colour reference.',
    },
    'invisi-tapes': {
      src: collectionTapes,
      webp: collectionTapesWebp,
      width: 864,
      height: 1152,
      alt: 'Development photograph. Caramel blonde hair in a side wave. Not a commercial colour reference.',
    },
  },
  salon: {
    src: salon,
    webp: salonWebp,
    width: 1152,
    height: 864,
    alt: 'Development photograph. A quiet salon interior with a burgundy chair. Not a commercial interior.',
  },
  journal: {
    methods: {
      src: journalMethods,
      webp: journalMethodsWebp,
      width: 1152,
      height: 864,
      alt: 'Development photograph. Wavy chestnut hair on ivory linen. Not a commercial colour reference.',
    },
    shade: {
      src: journalShade,
      webp: journalShadeWebp,
      width: 1152,
      height: 864,
      alt: 'Development photograph. Close view of caramel hair. Not a commercial colour reference.',
    },
    care: {
      src: journalCare,
      webp: journalCareWebp,
      width: 1152,
      height: 864,
      alt: 'Development photograph. A honey-blonde chignon, seen from behind. Not a commercial colour reference.',
    },
  },
} as const
