interface AccountFailure {
  statusCode?: number
  status?: number
  data?: { fields?: Record<string, string>, message?: string }
}

export function accountStatus(error: unknown): number | null {
  if (!error || typeof error !== 'object') {
    return null
  }
  const value = error as AccountFailure
  return value.statusCode ?? value.status ?? null
}

export function accountFields(error: unknown): Record<string, string> {
  if (!error || typeof error !== 'object') {
    return {}
  }
  return (error as AccountFailure).data?.fields ?? {}
}

export function accountMessage(error: unknown, fallback: string): string {
  if (!error || typeof error !== 'object') {
    return fallback
  }
  return (error as AccountFailure).data?.message || fallback
}

export async function useAccountData<T>(key: string, request: () => Promise<T>) {
  const route = useRoute()
  const nuxtApp = useNuxtApp()
  const result = await useAsyncData(key, request)
  if (accountStatus(result.error.value) === 401) {
    await nuxtApp.runWithContext(() => navigateTo(`/account/login?return=${encodeURIComponent(route.path)}`, { redirectCode: 302 }))
  }
  return result
}
