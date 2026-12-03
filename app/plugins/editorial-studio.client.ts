export default defineNuxtPlugin(() => {
  const allowed = () => {
    const path = window.location.pathname
    return path.startsWith('/preview/editorial') || path.startsWith('/editorial/private') || path.startsWith('/_studio')
  }
  const trim = () => {
    if (allowed()) {
      return
    }
    document.querySelectorAll('nuxt-studio').forEach(element => element.remove())
  }
  const observer = new MutationObserver(trim)
  observer.observe(document.documentElement, { childList: true, subtree: true })
  trim()
})
