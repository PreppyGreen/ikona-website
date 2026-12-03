import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, describe, expect, it } from 'vitest'
import { repairContentDatabase } from '../../server/utils/content-database'

const directories: string[] = []

function databasePath(): string {
  const directory = mkdtempSync(join(tmpdir(), 'ikona-content-'))
  directories.push(directory)
  return join(directory, 'content.sqlite')
}

afterEach(() => {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

describe('content database repair', () => {
  it('leaves a completed database in place', () => {
    const filename = databasePath()
    const db = new DatabaseSync(filename)
    db.exec(`CREATE TABLE _content_info (id TEXT, version TEXT, ready INTEGER)`)
    db.prepare(`INSERT INTO _content_info (id, version, ready) VALUES (?, ?, ?)`).run('checksum_editorial', 'v3.5.0--current', 1)
    db.close()

    expect(repairContentDatabase(filename, 'v3.5.0')).toBe('ready')

    const changed = databasePath()
    const changedDb = new DatabaseSync(changed)
    changedDb.exec(`CREATE TABLE _content_info (id TEXT, version TEXT, ready INTEGER)`)
    changedDb.prepare(`INSERT INTO _content_info (id, version, ready) VALUES (?, ?, ?)`).run('checksum_editorial', 'other-module--hash', 1)
    changedDb.close()
    expect(repairContentDatabase(changed, 'v3.5.0')).toBe('replaced')
    expect(readFileSync(filename).byteLength).toBeGreaterThan(0)
  })

  it('replaces an unfinished restoration and an unreadable file', () => {
    const unfinished = databasePath()
    const db = new DatabaseSync(unfinished)
    db.exec(`CREATE TABLE _content_info (id TEXT, ready INTEGER)`)
    db.prepare(`INSERT INTO _content_info (id, ready) VALUES (?, ?)`).run('checksum_editorial', 0)
    db.close()
    expect(repairContentDatabase(unfinished)).toBe('replaced')
    expect(() => readFileSync(unfinished)).toThrow()

    const partial = databasePath()
    const partialDb = new DatabaseSync(partial)
    partialDb.exec(`CREATE TABLE _content_editorial (id TEXT)`)
    partialDb.close()
    expect(repairContentDatabase(partial)).toBe('replaced')

    const broken = databasePath()
    writeFileSync(broken, 'not a database')
    expect(repairContentDatabase(broken)).toBe('replaced')
    expect(repairContentDatabase(databasePath())).toBe('absent')
  })
})
