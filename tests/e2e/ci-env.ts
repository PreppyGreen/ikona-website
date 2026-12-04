import { existsSync, readFileSync } from 'node:fs'

/** Read one env assignment without logging the value. */
export function envAssignmentPresent(source: string, name: string) {
  const line = source.split('\n').find(entry => entry.startsWith(`${name}=`))
  if (!line) {
    return false
  }
  const value = line.slice(name.length + 1).trim().replace(/^["']|["']$/g, '')
  return value.length > 0
}

function defined(name: string) {
  if ((process.env[name] ?? '').trim().length > 0) {
    return true
  }
  if (!existsSync('.env')) {
    return false
  }
  return envAssignmentPresent(readFileSync('.env', 'utf8'), name)
}

export function developmentStoreConfigured() {
  return defined('NUXT_SHOPIFY_STORE_DOMAIN')
    && defined('NUXT_SHOPIFY_STOREFRONT_PRIVATE_TOKEN')
    && defined('NUXT_SHOPIFY_CUSTOMER_CLIENT_ID')
    && defined('NUXT_SHOPIFY_SESSION_KEY')
}

export function editorialPreviewConfigured() {
  return defined('NUXT_EDITORIAL_EDITORS')
}

export function editorEmail() {
  const fromProcess = process.env.NUXT_EDITORIAL_EDITORS?.split(',')[0]?.trim() ?? ''
  if (fromProcess.length > 0) {
    return fromProcess
  }
  if (!existsSync('.env')) {
    return ''
  }
  const line = readFileSync('.env', 'utf8').split('\n').find(entry => entry.startsWith('NUXT_EDITORIAL_EDITORS='))
  return line?.slice('NUXT_EDITORIAL_EDITORS='.length).split(',')[0]?.trim().replace(/^["']|["']$/g, '') ?? ''
}
