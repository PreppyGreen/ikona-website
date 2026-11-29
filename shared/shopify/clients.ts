import { adminEndpoint, customerApiDiscoveryUrl, isAllowedShopifyUrl, isPinnedCustomerGraphqlUrl, openIdDiscoveryUrl, storefrontEndpoint } from './endpoints.ts'
import { ShopifyRequestError } from './errors.ts'
import { executeGraphQL } from './graphql.ts'
import { sanitiseShopifyText } from './sanitize.ts'
import { readCustomerGraphqlUrl, readJsonWebKeySet, readOpenIdConfiguration, type JsonWebKeySet, type OpenIdConfiguration } from './oauth.ts'
import { SHOPIFY_REQUEST_TIMEOUT_MS } from './version.ts'

async function readJson(response: Response, secrets: readonly string[]): Promise<unknown> {
  const text = await response.text()
  if (!response.ok) {
    throw new ShopifyRequestError(sanitiseShopifyText(text || 'Shopify discovery failed', secrets), {
      status: response.status,
      requestId: response.headers.get('x-request-id'),
      codes: ['DISCOVERY'],
    })
  }
  try {
    return JSON.parse(text) as unknown
  }
  catch {
    throw new ShopifyRequestError('Shopify discovery failed', {
      status: response.status,
      requestId: response.headers.get('x-request-id'),
      codes: ['DISCOVERY'],
    })
  }
}

export async function discoverOpenId(storeDomain: string, fetchImpl: typeof fetch = fetch): Promise<OpenIdConfiguration> {
  const response = await fetchImpl(openIdDiscoveryUrl(storeDomain), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(SHOPIFY_REQUEST_TIMEOUT_MS),
  })
  const body = await readJson(response, [])
  const configuration = readOpenIdConfiguration(body, storeDomain)
  if (!configuration) {
    throw new ShopifyRequestError('Shopify authentication endpoints were rejected', {
      status: response.status,
      requestId: response.headers.get('x-request-id'),
      codes: ['DISCOVERY'],
    })
  }
  return configuration
}

export async function fetchJsonWebKeySet(jwksUri: string, storeDomain: string, fetchImpl: typeof fetch = fetch): Promise<JsonWebKeySet> {
  if (!isAllowedShopifyUrl(jwksUri, storeDomain)) {
    throw new ShopifyRequestError('Shopify authentication endpoints were rejected', {
      status: 0,
      requestId: null,
      codes: ['DISCOVERY'],
    })
  }
  const response = await fetchImpl(jwksUri, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(SHOPIFY_REQUEST_TIMEOUT_MS),
  })
  const body = await readJson(response, [])
  const keys = readJsonWebKeySet(body)
  if (!keys) {
    throw new ShopifyRequestError('Shopify authentication endpoints were rejected', {
      status: response.status,
      requestId: response.headers.get('x-request-id'),
      codes: ['DISCOVERY'],
    })
  }
  return keys
}

export async function discoverCustomerGraphql(storeDomain: string, fetchImpl: typeof fetch = fetch): Promise<string> {
  const response = await fetchImpl(customerApiDiscoveryUrl(storeDomain), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(SHOPIFY_REQUEST_TIMEOUT_MS),
  })
  const body = await readJson(response, [])
  const url = readCustomerGraphqlUrl(body, storeDomain)
  if (!url) {
    throw new ShopifyRequestError('Shopify Customer Account API is not on the pinned version', {
      status: response.status,
      requestId: response.headers.get('x-request-id'),
      codes: ['VERSION'],
    })
  }
  return url
}

export function storefrontRequest<T>(input: {
  storeDomain: string
  token: string
  query: string
  variables?: Record<string, unknown>
  buyerIp?: string | null
  extraSecrets?: readonly string[]
  fetchImpl?: typeof fetch
}) {
  const headers: Record<string, string> = {
    'Shopify-Storefront-Private-Token': input.token,
  }
  if (input.buyerIp) {
    headers['Shopify-Storefront-Buyer-IP'] = input.buyerIp
  }
  return executeGraphQL<T>({
    url: storefrontEndpoint(input.storeDomain),
    query: input.query,
    variables: input.variables,
    headers,
    secrets: [input.token, ...(input.extraSecrets ?? [])],
    fetchImpl: input.fetchImpl,
  })
}

export function adminRequest<T>(input: {
  storeDomain: string
  token: string
  query: string
  variables?: Record<string, unknown>
  extraSecrets?: readonly string[]
  fetchImpl?: typeof fetch
}) {
  return executeGraphQL<T>({
    url: adminEndpoint(input.storeDomain),
    query: input.query,
    variables: input.variables,
    headers: { 'X-Shopify-Access-Token': input.token },
    secrets: [input.token, ...(input.extraSecrets ?? [])],
    fetchImpl: input.fetchImpl,
  })
}

export function customerRequest<T>(input: {
  storeDomain: string
  graphqlUrl: string
  accessToken: string
  query: string
  variables?: Record<string, unknown>
  origin: string
  fetchImpl?: typeof fetch
}) {
  if (!isPinnedCustomerGraphqlUrl(input.graphqlUrl, input.storeDomain)) {
    throw new ShopifyRequestError('Shopify Customer Account API is not on the pinned version', {
      status: 0,
      requestId: null,
      codes: ['VERSION'],
    })
  }
  return executeGraphQL<T>({
    url: input.graphqlUrl,
    query: input.query,
    variables: input.variables,
    headers: {
      Authorization: input.accessToken,
      Origin: input.origin,
      'User-Agent': 'IKONA-Hair/phase-1b',
    },
    secrets: [input.accessToken],
    fetchImpl: input.fetchImpl,
  })
}

export async function postTokenRequest(input: {
  url: string
  body: URLSearchParams
  origin: string
  secrets: readonly string[]
  fetchImpl?: typeof fetch
}): Promise<unknown> {
  const fetchImpl = input.fetchImpl ?? fetch
  let response: Response
  try {
    response = await fetchImpl(input.url, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
        Origin: input.origin,
        'User-Agent': 'IKONA-Hair/phase-1b',
      },
      body: input.body,
      signal: AbortSignal.timeout(SHOPIFY_REQUEST_TIMEOUT_MS),
    })
  }
  catch (error) {
    const name = error instanceof Error ? error.name : ''
    throw new ShopifyRequestError(name === 'TimeoutError' || name === 'AbortError' ? 'Shopify request timed out' : 'Shopify request failed', {
      status: 0,
      requestId: null,
      codes: [name === 'TimeoutError' || name === 'AbortError' ? 'TIMEOUT' : 'NETWORK'],
    })
  }
  if (!response.ok) {
    throw new ShopifyRequestError('Shopify token request failed', {
      status: response.status,
      requestId: response.headers.get('x-request-id'),
      codes: ['TOKEN'],
    })
  }
  try {
    return await response.json() as unknown
  }
  catch {
    throw new ShopifyRequestError('Shopify token request failed', {
      status: response.status,
      requestId: response.headers.get('x-request-id'),
      codes: ['TOKEN'],
    })
  }
}
