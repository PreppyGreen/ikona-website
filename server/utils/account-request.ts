import type { H3Event } from 'h3'
import type { AccountRequest } from '../services/shopify/account-data'
import { shopifyEnv } from './account-response'

export function accountRequest(event: H3Event): AccountRequest {
  return {
    env: shopifyEnv(),
    siteUrl: String(useRuntimeConfig().public.siteUrl),
    cookies: {
      session: getCookie(event, 'ikona_session'),
      refresh: getCookie(event, 'ikona_refresh'),
      idToken: getCookie(event, 'ikona_id_token'),
      customer: getCookie(event, 'ikona_customer'),
    },
  }
}
