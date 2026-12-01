import { createHash } from 'node:crypto'

const retiredSessions = new Set<string>()

function sessionKey(sessionCookie: string): string {
  return createHash('sha256').update(sessionCookie).digest('base64url')
}

/** A logged-out or rejected session cookie must not be applied to a basket again in this process. */
export function retireRetailSession(sessionCookie: string | undefined): void {
  if (!sessionCookie) {
    return
  }
  retiredSessions.add(sessionKey(sessionCookie))
}

export function retailSessionRetired(sessionCookie: string | undefined): boolean {
  if (!sessionCookie) {
    return false
  }
  return retiredSessions.has(sessionKey(sessionCookie))
}
