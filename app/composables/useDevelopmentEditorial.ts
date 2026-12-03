import { developmentEditorialEnabled } from '#shared/editorial/development'

export function useDevelopmentEditorial() {
  return developmentEditorialEnabled(import.meta.dev, useRuntimeConfig().public.environment)
}
