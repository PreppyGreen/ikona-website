export function useDeskSession() {
  const route = useRoute()
  const token = useState<string | null>('ikona-desk-token', () => null)
  const state = useState<'pending' | 'ready' | 'missing'>('ikona-desk-session', () => 'pending')
  const fixture = computed(() => typeof route.query.fixture === 'string' && route.query.fixture.length > 0)

  onMounted(() => {
    if (fixture.value) {
      state.value = 'ready'
      return
    }
    const started = Date.now()
    const timer = window.setInterval(() => {
      const shopify = (window as Window & { shopify?: { idToken?: () => Promise<string> } }).shopify
      if (!shopify?.idToken) {
        if (Date.now() - started > 4000) {
          window.clearInterval(timer)
          state.value = 'missing'
        }
        return
      }
      window.clearInterval(timer)
      void shopify.idToken().then((value) => {
        token.value = value || null
        state.value = value ? 'ready' : 'missing'
      }).catch(() => {
        state.value = 'missing'
      })
    }, 200)
  })

  return { token, state, fixture }
}
