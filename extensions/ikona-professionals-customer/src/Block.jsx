import { render } from 'preact'
import { useEffect, useState } from 'preact/hooks'

const APP_ORIGIN = 'https://splashing-enforced-jittery.ngrok-free.dev'
const CUSTOMER_GID = /^gid:\/\/shopify\/Customer\/(\d{1,20})$/

export default async function extension() {
  render(<CustomerBlock />, document.body)
}

function CustomerBlock() {
  const customerId = shopify.data.selected?.[0]?.id ?? ''
  const number = CUSTOMER_GID.exec(customerId)?.[1] ?? ''
  const [detail, setDetail] = useState(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!number) {
      setFailed(true)
      return
    }
    let cancelled = false
    setFailed(false)
    setDetail(null)
    void shopify.auth.idToken().then(async (token) => {
      const response = await fetch(`${APP_ORIGIN}/api/admin/professionals/${number}`, {
        headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
      })
      if (!response.ok) {
        throw new Error('unavailable')
      }
      const body = await response.json()
      if (!cancelled) {
        setDetail(body)
      }
    }).catch(() => {
      if (!cancelled) {
        setFailed(true)
      }
    })
    return () => {
      cancelled = true
    }
  }, [number, attempt])

  const reviewUrl = `https://admin.shopify.com/store/ikona-development/apps/${shopify.config.apiKey}/admin/professionals/${number}`
  const block = detail?.customerBlock ?? null
  return (
    <s-admin-block heading="IKONA Professionals">
      {!detail
        ? (
            <s-stack gap="base">
              <s-text>{failed ? 'The professional record could not be read.' : 'Loading the professional record.'}</s-text>
              {failed ? <s-button variant="secondary" onClick={() => setAttempt(value => value + 1)}>Try again</s-button> : null}
            </s-stack>
          )
        : (
            <s-stack gap="base">
              <s-badge tone={block?.tone ?? 'neutral'}>{block?.badge ?? 'Professional record'}</s-badge>
              {(block?.rows ?? []).map(row => (
                <s-text key={row.label}>{row.label}: {row.value}</s-text>
              ))}
              {block?.actionLabel
                ? <s-button href={reviewUrl}>{block.actionLabel}</s-button>
                : null}
            </s-stack>
          )}
    </s-admin-block>
  )
}
