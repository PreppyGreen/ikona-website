import { existsSync, rmSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { CONTENT_DATABASE_FILENAME } from '../../shared/content/database-file'

export { CONTENT_DATABASE_FILENAME }

export type ContentDatabaseRepair = 'absent' | 'ready' | 'replaced'

function removeDatabase(filename: string) {
  rmSync(filename, { force: true })
  rmSync(`${filename}-wal`, { force: true })
  rmSync(`${filename}-shm`, { force: true })
}

function versionChanged(db: DatabaseSync, databaseVersion: string | undefined): boolean {
  if (!databaseVersion) {
    return false
  }
  const rows = db.prepare(`SELECT version FROM _content_info WHERE id LIKE 'checksum_%'`).all() as { version: unknown }[]
  return rows.some(row => typeof row.version !== 'string' || !row.version.startsWith(`${databaseVersion}--`))
}

function databaseNeedsReplacement(filename: string, databaseVersion?: string): boolean {
  try {
    const db = new DatabaseSync(filename, { readOnly: true, timeout: 0 })
    try {
      const info = db.prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = '_content_info'`).all()
      if (info.length === 0) {
        const content = db.prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE '_content\\_%' ESCAPE '\\'`).all()
        return content.length > 0
      }
      if (versionChanged(db, databaseVersion)) {
        return true
      }
      const rows = db.prepare(`SELECT ready FROM _content_info WHERE id LIKE 'checksum_%'`).all() as { ready: unknown }[]
      return rows.some(row => !readyValue(row.ready))
    }
    finally {
      db.close()
    }
  }
  catch {
    return true
  }
}

function readyValue(value: unknown): boolean {
  return value === 1 || value === true
}

export function repairContentDatabase(filename: string, databaseVersion?: string): ContentDatabaseRepair {
  if (!existsSync(filename)) {
    return 'absent'
  }
  if (!databaseNeedsReplacement(filename, databaseVersion)) {
    return 'ready'
  }
  removeDatabase(filename)
  return 'replaced'
}
