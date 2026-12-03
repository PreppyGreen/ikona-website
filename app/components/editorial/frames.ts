import { homePhotographs } from '../home/photography'
import type { EditorialFrame } from '#shared/editorial/document'

export function editorialFrame(frame: EditorialFrame) {
  if (frame === 'salon') {
    return homePhotographs.salon
  }
  return homePhotographs.journal[frame]
}
