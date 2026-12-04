import type { Page } from '@playwright/test'

function ignored(text: string) {
  return text.includes('/__devtools/embedded.js')
    || text.includes("Blocked script execution in 'about:blank'")
}

export function recordPageErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => {
    if (!ignored(error.message)) {
      errors.push(error.message)
    }
  })
  page.on('console', (message) => {
    if (message.type() === 'error' && !ignored(message.text())) {
      errors.push(message.text())
    }
  })
  return errors
}
