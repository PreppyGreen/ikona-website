import { navigateTo, preloadPayload, preloadRouteComponents } from '#app'

function internalDestination(anchor: HTMLAnchorElement) {
  if (anchor.target && anchor.target.toLowerCase() !== '_self') {
    return null
  }
  if (anchor.hasAttribute('download') || anchor.dataset.native !== undefined) {
    return null
  }
  const raw = anchor.getAttribute('href')
  if (!raw || raw.startsWith('#') || raw.startsWith('mailto:') || raw.startsWith('tel:')) {
    return null
  }
  let url: URL
  try {
    url = new URL(raw, window.location.href)
  }
  catch {
    return null
  }
  if (url.origin !== window.location.origin) {
    return null
  }
  const path = url.pathname
  if (path.startsWith('/account') || path.startsWith('/admin') || path.startsWith('/api') || path === '/professionals/apply') {
    return null
  }
  return url
}

export default defineNuxtPlugin((nuxtApp) => {
  const warmed = new Set<string>()

  function warm(url: URL) {
    const path = `${url.pathname}${url.search}${url.hash}`
    if (warmed.has(path)) {
      return
    }
    warmed.add(path)
    void preloadRouteComponents(path)
    void preloadPayload(path).catch(() => {})
  }

  document.addEventListener('pointerenter', (event) => {
    const anchor = event.target instanceof Element ? event.target.closest('a') : null
    if (!(anchor instanceof HTMLAnchorElement)) {
      return
    }
    const url = internalDestination(anchor)
    if (url) {
      warm(url)
    }
  }, true)

  document.addEventListener('focusin', (event) => {
    const anchor = event.target instanceof Element ? event.target.closest('a') : null
    if (!(anchor instanceof HTMLAnchorElement)) {
      return
    }
    const url = internalDestination(anchor)
    if (url) {
      warm(url)
    }
  }, true)

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return
    }
    const anchor = event.target instanceof Element ? event.target.closest('a') : null
    if (!(anchor instanceof HTMLAnchorElement)) {
      return
    }
    const url = internalDestination(anchor)
    if (!url) {
      return
    }
    event.preventDefault()
    const path = `${url.pathname}${url.search}${url.hash}`
    try {
      const pending = nuxtApp.runWithContext(() => navigateTo(path))
      void Promise.resolve(pending).catch(() => {
        window.location.assign(url.href)
      })
    }
    catch {
      window.location.assign(url.href)
    }
  })
})
