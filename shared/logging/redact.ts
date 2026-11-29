const SENSITIVE_KEY = /cookie|authorization|secret|token|password|set-cookie|verifier|email|checkouturl|cartid|basketid|companylocation|purchasingcompany|analytics_trace_id|error_description|error_uri/i

export function redact(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(item => redact(item))
  }
  if (value && typeof value === 'object') {
    const output: Record<string, unknown> = {}
    for (const [key, item] of Object.entries(value)) {
      output[key] = SENSITIVE_KEY.test(key) ? '[redacted]' : redact(item)
    }
    return output
  }
  return value
}
