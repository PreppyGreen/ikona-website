const TOKEN_PREFIX = /\b(?:shpat|shpca|shpss|shpct)_[A-Za-z0-9]+/g

export function sanitiseShopifyText(message: string, secrets: readonly string[]): string {
  let output = message.replace(TOKEN_PREFIX, '[redacted]')
  for (const secret of secrets) {
    if (secret.length >= 8 && output.includes(secret)) {
      output = output.split(secret).join('[redacted]')
    }
  }
  return output.slice(0, 300)
}
