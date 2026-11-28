import { createHash, timingSafeEqual } from 'node:crypto'

export function secretsMatch(left: string, right: string): boolean {
  const a = createHash('sha256').update(left).digest()
  const b = createHash('sha256').update(right).digest()
  return timingSafeEqual(a, b)
}

export function isTrustedOrigin(input: {
  verify: boolean
  provided?: string | null
  current?: string | null
  previous?: string | null
}): boolean {
  if (!input.verify) {
    return true
  }
  const provided = input.provided ?? ''
  const current = input.current ?? ''
  if (!provided || !current) {
    return false
  }
  if (secretsMatch(provided, current)) {
    return true
  }
  const previous = input.previous ?? ''
  return previous.length > 0 && secretsMatch(provided, previous)
}

export function isVerificationEnabled(value: unknown): boolean {
  return value === true || value === 'true'
}
