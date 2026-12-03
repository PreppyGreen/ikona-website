import type { EditorialFrame } from '#shared/editorial/document'
import { homePhotographs } from '../home/photography'

const catalogue = {
  weft: { src: '/api/editorial/media/genius-weft-primary', width: 1200, height: 1500, alt: 'A weft of straight blonde hair with a stitched band.' },
  'weft-detail': { src: '/api/editorial/media/genius-weft-application', width: 1200, height: 1500, alt: 'Close view of a stitched weft track.' },
  'weft-texture': { src: '/api/editorial/media/genius-weft-texture', width: 1200, height: 1500, alt: 'Close view of straight blonde hair texture.' },
  nano: { src: '/api/editorial/media/nano-extensions-primary', width: 1200, height: 1500, alt: 'Strands of hair gathered with a nano ring.' },
  'nano-detail': { src: '/api/editorial/media/nano-extensions-application', width: 1200, height: 1500, alt: 'Close view of a nano ring holding strands of hair.' },
  'nano-texture': { src: '/api/editorial/media/nano-extensions-texture', width: 1200, height: 1500, alt: 'Close view of fine hair strands.' },
  tape: { src: '/api/editorial/media/invisi-tapes-primary', width: 1200, height: 1500, alt: 'Tape-tab hair extensions laid on a light ground.' },
  'tape-detail': { src: '/api/editorial/media/invisi-tapes-application', width: 1200, height: 1500, alt: 'Close view of an adhesive tape tab on hair.' },
  'tape-texture': { src: '/api/editorial/media/invisi-tapes-texture', width: 1200, height: 1500, alt: 'Close view of smooth hair texture.' },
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
  shade: { ...homePhotographs.journal.shade, alt: 'Close view of caramel hair.' },
  care: { ...homePhotographs.journal.care, alt: 'A honey-blonde chignon, seen from behind.' },
  salon: { ...homePhotographs.salon, alt: 'A salon interior with a burgundy chair and a quiet window.' },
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
