import { CONTENT_DATABASE_FILENAME, repairContentDatabase } from '../utils/content-database'

export default defineNitroPlugin(() => {
  const config = useRuntimeConfig() as { content?: { databaseVersion?: unknown } }
  const databaseVersion = typeof config.content?.databaseVersion === 'string' ? config.content.databaseVersion : undefined
  repairContentDatabase(CONTENT_DATABASE_FILENAME, databaseVersion)
})
