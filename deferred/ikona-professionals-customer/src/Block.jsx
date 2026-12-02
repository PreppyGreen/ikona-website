import '@shopify/ui-extensions/preact'
import { render } from 'preact'

export default async () => {
  render(<Extension />, document.body)
}

function Extension() {
  return (
    <s-admin-block heading="IKONA Professionals">
      <s-text>Extension runtime operational.</s-text>
    </s-admin-block>
  )
}
