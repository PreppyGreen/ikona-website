import heroDesktop from '../../../config/homepage/imagery/hero-desktop.jpg'
import heroMobile from '../../../config/homepage/imagery/hero-mobile.jpg'
import collectionWefts from '../../../config/homepage/imagery/collection-wefts.jpg'
import collectionNanos from '../../../config/homepage/imagery/collection-nanos.jpg'
import collectionTapes from '../../../config/homepage/imagery/collection-tapes.jpg'
import salon from '../../../config/homepage/imagery/salon.jpg'
import journalMethods from '../../../config/homepage/imagery/journal-shade.jpg'
import journalShade from '../../../config/homepage/imagery/journal-care.jpg'
import journalCare from '../../../config/homepage/imagery/journal-style.jpg'

export const homePhotographs = {
  hero: {
    desktop: { src: heroDesktop, width: 1280, height: 720 },
    mobile: { src: heroMobile, width: 864, height: 1152 },
    alt: 'Development photograph. Campaign portrait with long hair on a burgundy ground. Not a commercial colour reference.',
  },
  collections: {
    'genius-wefts': {
      src: collectionWefts,
      width: 864,
      height: 1152,
      alt: 'Development photograph. Honey-blonde hair, seen from behind. Not a commercial colour reference.',
    },
    nanos: {
      src: collectionNanos,
      width: 864,
      height: 1152,
      alt: 'Development photograph. Straight dark brown hair over a shoulder. Not a commercial colour reference.',
    },
    'invisi-tapes': {
      src: collectionTapes,
      width: 864,
      height: 1152,
      alt: 'Development photograph. Caramel blonde hair in a side wave. Not a commercial colour reference.',
    },
  },
  salon: {
    src: salon,
    width: 1152,
    height: 864,
    alt: 'Development photograph. A quiet salon interior with a burgundy chair. Not a commercial interior.',
  },
  journal: {
    methods: {
      src: journalMethods,
      width: 1152,
      height: 864,
      alt: 'Development photograph. Wavy chestnut hair on ivory linen. Not a commercial colour reference.',
    },
    shade: {
      src: journalShade,
      width: 1152,
      height: 864,
      alt: 'Development photograph. Close view of caramel hair. Not a commercial colour reference.',
    },
    care: {
      src: journalCare,
      width: 1152,
      height: 864,
      alt: 'Development photograph. A honey-blonde chignon, seen from behind. Not a commercial colour reference.',
    },
  },
} as const
