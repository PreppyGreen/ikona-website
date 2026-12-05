import type { EditorialFrame } from '#shared/editorial/document'
import story from '../../../config/editorial/imagery/story-hero.jpg'
import storyWebp from '../../../config/editorial/imagery/story-hero.webp'
import belief from '../../../config/editorial/imagery/belief.jpg'
import beliefWebp from '../../../config/editorial/imagery/belief.webp'
import luxury from '../../../config/editorial/imagery/luxury.jpg'
import luxuryWebp from '../../../config/editorial/imagery/luxury.webp'
import lengths from '../../../config/editorial/imagery/lengths.jpg'
import lengthsWebp from '../../../config/editorial/imagery/lengths.webp'
import wheel from '../../../config/editorial/imagery/wheel.jpg'
import wheelWebp from '../../../config/editorial/imagery/wheel.webp'
import methodsHero from '../../../config/editorial/imagery/methods-hero.jpg'
import methodsHeroWebp from '../../../config/editorial/imagery/methods-hero.webp'
import shadeHero from '../../../config/editorial/imagery/shade-hero.jpg'
import shadeHeroWebp from '../../../config/editorial/imagery/shade-hero.webp'
import choosingHero from '../../../config/editorial/imagery/choosing-hero.jpg'
import choosingHeroWebp from '../../../config/editorial/imagery/choosing-hero.webp'
import { homePhotographs } from '../home/photography'
import weft from '../../../config/catalogue/imagery/genius-weft-primary.jpg'
import weftWebp from '../../../config/catalogue/imagery/genius-weft-primary.webp'
import weftDetail from '../../../config/catalogue/imagery/genius-weft-application.jpg'
import weftDetailWebp from '../../../config/catalogue/imagery/genius-weft-application.webp'
import weftTexture from '../../../config/catalogue/imagery/genius-weft-texture.jpg'
import weftTextureWebp from '../../../config/catalogue/imagery/genius-weft-texture.webp'
import nano from '../../../config/catalogue/imagery/nano-extensions-primary.jpg'
import nanoWebp from '../../../config/catalogue/imagery/nano-extensions-primary.webp'
import nanoDetail from '../../../config/catalogue/imagery/nano-extensions-application.jpg'
import nanoDetailWebp from '../../../config/catalogue/imagery/nano-extensions-application.webp'
import nanoTexture from '../../../config/catalogue/imagery/nano-extensions-texture.jpg'
import nanoTextureWebp from '../../../config/catalogue/imagery/nano-extensions-texture.webp'
import tape from '../../../config/catalogue/imagery/invisi-tapes-primary.jpg'
import tapeWebp from '../../../config/catalogue/imagery/invisi-tapes-primary.webp'
import tapeDetail from '../../../config/catalogue/imagery/invisi-tapes-application.jpg'
import tapeDetailWebp from '../../../config/catalogue/imagery/invisi-tapes-application.webp'
import tapeTexture from '../../../config/catalogue/imagery/invisi-tapes-texture.jpg'
import tapeTextureWebp from '../../../config/catalogue/imagery/invisi-tapes-texture.webp'

const catalogue = {
  weft: { src: weft, webp: weftWebp, width: 1200, height: 1500, alt: 'A weft of straight blonde hair with a stitched band.' },
  'weft-detail': { src: weftDetail, webp: weftDetailWebp, width: 1200, height: 1500, alt: 'Close view of a stitched weft track.' },
  'weft-texture': { src: weftTexture, webp: weftTextureWebp, width: 1200, height: 1500, alt: 'Close view of straight blonde hair texture.' },
  nano: { src: nano, webp: nanoWebp, width: 1200, height: 1500, alt: 'Strands of hair gathered with a nano ring.' },
  'nano-detail': { src: nanoDetail, webp: nanoDetailWebp, width: 1200, height: 1500, alt: 'Close view of a nano ring holding strands of hair.' },
  'nano-texture': { src: nanoTexture, webp: nanoTextureWebp, width: 1200, height: 1500, alt: 'Close view of fine hair strands.' },
  tape: { src: tape, webp: tapeWebp, width: 1200, height: 1500, alt: 'Tape-tab hair extensions laid on a light ground.' },
  'tape-detail': { src: tapeDetail, webp: tapeDetailWebp, width: 1200, height: 1500, alt: 'Close view of an adhesive tape tab on hair.' },
  'tape-texture': { src: tapeTexture, webp: tapeTextureWebp, width: 1200, height: 1500, alt: 'Close view of smooth hair texture.' },
} as const

const lifestyle = {
  blonde: { ...homePhotographs.collections['genius-wefts'], alt: 'Wavy honey-blonde hair, seen from behind.' },
  brunette: { ...homePhotographs.collections.nanos, alt: 'Straight dark brown hair over a shoulder.' },
  wave: { ...homePhotographs.collections['invisi-tapes'], alt: 'Caramel blonde hair in a side wave.' },
  portrait: {
    src: homePhotographs.hero.desktop.src,
    webp: homePhotographs.hero.desktop.webp,
    width: homePhotographs.hero.desktop.width,
    height: homePhotographs.hero.desktop.height,
    alt: 'A campaign portrait with long hair on a burgundy ground.',
  },
  methods: { ...homePhotographs.journal.methods, alt: 'Wavy chestnut hair on ivory linen.' },
  'methods-hero': {
    src: methodsHero,
    webp: methodsHeroWebp,
    width: 1024,
    height: 682,
    alt: 'A weft, nano rings, and tape-tab extensions laid on champagne silk.',
  },
  shade: { ...homePhotographs.journal.shade, alt: 'Close view of caramel hair.' },
  care: { ...homePhotographs.journal.care, alt: 'A honey-blonde chignon, seen from behind.' },
  salon: { ...homePhotographs.salon, alt: 'A salon interior with a burgundy chair and a quiet window.' },
  story: {
    src: story,
    webp: storyWebp,
    width: 1024,
    height: 576,
    alt: 'Long wavy brown hair seen from behind, with a champagne silk drape, in a room with a burgundy wall.',
  },
  belief: {
    src: belief,
    webp: beliefWebp,
    width: 828,
    height: 1024,
    alt: 'Close view of wavy copper hair.',
  },
  luxury: {
    src: luxury,
    webp: luxuryWebp,
    width: 1024,
    height: 682,
    alt: 'An IKONA box with blonde hair, a care guide, glossing elixir and a brush, on burgundy silk.',
  },
  lengths: {
    src: lengths,
    webp: lengthsWebp,
    width: 1024,
    height: 828,
    alt: 'Three lengths of hair seen from behind, marked 20, 22 and 24 inches.',
  },
  wheel: {
    src: wheel,
    webp: wheelWebp,
    width: 655,
    height: 655,
    alt: 'IKONA Hair Extensions colour wheel, with ten labelled hair shades.',
  },
  'shade-hero': {
    src: shadeHero,
    webp: shadeHeroWebp,
    width: 1024,
    height: 682,
    alt: 'Wavy hair in a range of shades, from dark brown to blonde.',
  },
  'choosing-hero': {
    src: choosingHero,
    webp: choosingHeroWebp,
    width: 1024,
    height: 682,
    alt: 'Wavy hair from dark brown to blonde, with details of a weft, nano rings, and tape tabs.',
  },
} as const

export function imageWebp(image: object) {
  const value = (image as { webp?: unknown }).webp
  return typeof value === 'string' ? value : undefined
}

export function editorialFrame(frame: EditorialFrame) {
  if (frame in catalogue) {
    return catalogue[frame as keyof typeof catalogue]
  }
  return lifestyle[frame as keyof typeof lifestyle]
}
