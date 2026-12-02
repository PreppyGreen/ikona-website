import { ShopifyRequestError } from './errors.ts'
import { sanitiseShopifyText } from './sanitize.ts'
import { SHOPIFY_REQUEST_TIMEOUT_MS } from './version.ts'

interface GraphQLErrorBody {
  message?: string
  extensions?: { code?: string }
}

function graphQLErrors(value: unknown): GraphQLErrorBody[] {
  if (Array.isArray(value)) {
    return value.flatMap(item => graphQLErrors(item))
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    return [{ message: value }]
  }
  if (!value || typeof value !== 'object') {
    return []
  }
  const error = value as GraphQLErrorBody
  return typeof error.message === 'string' || error.extensions ? [error] : []
}

interface GraphQLBody<T> {
  data?: T
  errors?: GraphQLErrorBody[]
}

export interface GraphQLSuccess<T> {
  data: T
  apiVersion: string | null
}

export async function executeGraphQL<T>(input: {
  url: string
  query: string
  variables?: Record<string, unknown>
  headers: Record<string, string>
  secrets: readonly string[]
  timeoutMs?: number
  fetchImpl?: typeof fetch
}): Promise<GraphQLSuccess<T>> {
  const fetchImpl = input.fetchImpl ?? fetch
  let response: Response
  try {
    response = await fetchImpl(input.url, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...input.headers,
      },
      body: JSON.stringify({ query: input.query, variables: input.variables ?? {} }),
      signal: AbortSignal.timeout(input.timeoutMs ?? SHOPIFY_REQUEST_TIMEOUT_MS),
    })
  }
  catch (error) {
    const name = error instanceof Error ? error.name : ''
    const timedOut = name === 'TimeoutError' || name === 'AbortError'
    throw new ShopifyRequestError(timedOut ? 'Shopify request timed out' : 'Shopify request failed', {
      status: 0,
      requestId: null,
      codes: [timedOut ? 'TIMEOUT' : 'NETWORK'],
    })
  }

  const requestId = response.headers.get('x-request-id')
  const apiVersion = response.headers.get('x-shopify-api-version')
  const text = await response.text()
  let body: GraphQLBody<T> | null = null
  if (text) {
    try {
      body = JSON.parse(text) as GraphQLBody<T>
    }
    catch {
      body = null
    }
  }

  const errors = graphQLErrors(body?.errors)
  const codes = errors.flatMap(error => error.extensions?.code ? [error.extensions.code] : [])
  if (!response.ok || !body || errors.length > 0 || body.data === undefined || body.data === null) {
    const detail = errors
      .map(error => error.message ?? '')
      .filter(Boolean)
      .join('; ')
    const message = detail
      ? sanitiseShopifyText(detail, input.secrets)
      : 'Shopify request failed'
    throw new ShopifyRequestError(message, {
      status: response.status,
      requestId,
      codes: codes.length > 0 ? codes : ['REQUEST_FAILED'],
    })
  }

  return { data: body.data, apiVersion }
}
