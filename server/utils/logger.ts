import { redact } from '../../shared/logging/redact'

type LogLevel = 'info' | 'warn' | 'error'

export function writeLog(level: LogLevel, message: string, fields: Record<string, unknown> = {}) {
  const payload = {
    time: new Date().toISOString(),
    level,
    message,
    ...(redact(fields) as Record<string, unknown>),
  }
  console.log(JSON.stringify(payload))
}
