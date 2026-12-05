import { emptyShopperBasket, type ShopperBasket } from '#shared/shopify/shopper-basket'

interface BasketPayload {
  basket: ShopperBasket
  notice: string | null
}

interface AddedLine extends BasketPayload {
  productTitle: string
  shade: string
  length: string
  quantity: number
  adjustment: string | null
}

let returnFocus: HTMLElement | null = null

function rememberFocus() {
  if (import.meta.client && document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
    returnFocus = document.activeElement
  }
}

function failureMessage(value: unknown) {
  if (value && typeof value === 'object' && 'data' in value) {
    const body = (value as { data?: { notice?: string, statusMessage?: string, message?: string } }).data
    const message = body?.notice || body?.statusMessage || body?.message
    if (message && message !== 'Server Error') {
      return message
    }
  }
  return 'The basket could not be updated. Your items are still saved.'
}

export function useBasket() {
  const basket = useState<ShopperBasket>('ikona-basket', () => emptyShopperBasket())
  const open = useState('ikona-basket-open', () => false)
  const busy = useState('ikona-basket-busy', () => false)
  const announcement = useState('ikona-basket-announcement', () => '')
  const notice = useState<string | null>('ikona-basket-notice', () => null)
  const loaded = useState('ikona-basket-loaded', () => false)
  const loadFailed = useState('ikona-basket-load-failed', () => false)
  const navigating = useState('ikona-basket-navigating', () => false)
  const generation = useState('ikona-basket-generation', () => 0)

  const count = computed(() => basket.value.totalQuantity)
  const packs = computed(() => count.value === 1 ? '1 pack' : `${count.value} packs`)

  function apply(next: ShopperBasket, message: string | null) {
    const notes: string[] = []
    if (message) {
      notes.push(message)
    }
    for (const line of next.lines) {
      const previous = basket.value.lines.find(item => item.id === line.id)
      if (previous?.unitPrice && line.unitPrice && previous.unitPrice !== line.unitPrice && line.productTitle) {
        notes.push(`The price of ${line.productTitle} has changed.`)
      }
    }
    basket.value = next
    notice.value = notes[0] ?? null
    if (notes.length > 0) {
      announcement.value = notes.join(' ')
    }
    return notes
  }

  async function refresh() {
    const token = ++generation.value
    announcement.value = 'Loading your basket.'
    try {
      const result = await $fetch<BasketPayload>('/api/basket')
      if (token !== generation.value) {
        return
      }
      const notes = apply(result.basket, result.notice)
      loadFailed.value = false
      if (notes.length === 0) {
        announcement.value = ''
      }
    }
    catch (error) {
      if (token === generation.value) {
        const message = failureMessage(error)
        notice.value = message
        announcement.value = message
        loadFailed.value = true
      }
    }
    finally {
      loaded.value = true
    }
  }

  function openDrawer() {
    rememberFocus()
    open.value = true
  }

  function takeFocus() {
    const target = returnFocus
    returnFocus = null
    return target
  }

  function closeDrawer() {
    open.value = false
  }

  async function addProduct(input: { handle: string, shade: string, length: string, quantity: number }) {
    if (busy.value) {
      return { ok: false as const, message: '' }
    }
    rememberFocus()
    busy.value = true
    notice.value = null
    announcement.value = 'Updating your basket.'
    const token = ++generation.value
    try {
      const result = await $fetch<AddedLine>(`/api/catalogue/products/${input.handle}`, { method: 'POST', body: input })
      if (token !== generation.value) {
        return { ok: true as const, adjustment: result.adjustment }
      }
      apply(result.basket, result.adjustment)
      loadFailed.value = false
      const summary = result.adjustment ?? `Added ${result.productTitle}, ${result.shade}, ${result.length}. ${result.quantity === 1 ? '1 pack' : `${result.quantity} packs`}.`
      announcement.value = summary
      open.value = true
      return { ok: true as const, adjustment: result.adjustment }
    }
    catch (error) {
      const message = failureMessage(error)
      notice.value = message
      announcement.value = message
      return { ok: false as const, message }
    }
    finally {
      busy.value = false
    }
  }

  async function setQuantity(id: string, quantity: number) {
    if (busy.value) {
      return
    }
    busy.value = true
    announcement.value = 'Updating your basket.'
    const token = ++generation.value
    try {
      const result = await $fetch<BasketPayload>('/api/basket', { method: 'PATCH', body: { id, quantity } })
      if (token === generation.value) {
        const removed = quantity === 0
        const message = result.notice ?? (removed ? 'Removed from your basket.' : null)
        const notes = apply(result.basket, message)
        loadFailed.value = false
        if (notes.length === 0) {
          const packs = quantity === 1 ? '1 pack' : `${quantity} packs`
          announcement.value = `Quantity updated to ${packs}.`
        }
      }
    }
    catch (error) {
      const message = failureMessage(error)
      notice.value = message
      announcement.value = message
    }
    finally {
      busy.value = false
    }
  }

  async function checkout() {
    if (busy.value || navigating.value || !basket.value.checkoutReady) {
      return
    }
    busy.value = true
    announcement.value = 'Opening checkout.'
    let left = false
    try {
      const result = await $fetch<{ url: string }>('/api/basket/checkout', { method: 'POST' })
      const destination = new URL(result.url)
      const shopifyHost = destination.hostname === 'ikona-development.myshopify.com' || destination.hostname.endsWith('.myshopify.com') || destination.hostname.endsWith('.shopify.com')
      if (destination.protocol !== 'https:' || !shopifyHost) {
        notice.value = 'Checkout could not be opened. Your basket has been kept.'
        announcement.value = notice.value
        return
      }
      left = true
      navigating.value = true
      window.location.assign(destination.toString())
    }
    catch (error) {
      const message = failureMessage(error)
      notice.value = message
      announcement.value = message
      await refresh()
    }
    finally {
      if (!left) {
        busy.value = false
      }
    }
  }

  return { basket, open, busy, loaded, loadFailed, announcement, notice, count, packs, refresh, openDrawer, closeDrawer, takeFocus, addProduct, setQuantity, checkout }
}
