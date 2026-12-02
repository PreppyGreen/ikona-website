import '@shopify/ui-extensions/preact'
import { render } from 'preact'
import { useEffect, useState } from 'preact/hooks'

const APP_ORIGIN = 'https://splashing-enforced-jittery.ngrok-free.dev'
const CUSTOMER_GID = /^gid:\/\/shopify\/Customer\/(\d{1,20})$/

export default function extension() {
  render(<CustomerBlock />, document.body)
}

function customerNumber() {
  const selected = shopify.data?.selected
  const id = Array.isArray(selected) ? selected[0]?.id : ''
  return CUSTOMER_GID.exec(typeof id === 'string' ? id : '')?.[1] ?? ''
}

function CustomerBlock() {
  const number = customerNumber()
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
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
          'ngrok-skip-browser-warning': '1',
        },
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

  const summary = detail?.customerDetails ?? null
  const collapsed = summary?.lines?.[0]
    ? `${summary.lines[0].label}: ${summary.lines[0].value}`.slice(0, 30)
    : 'Professional record'
  const apiKey = shopify.config?.apiKey || 'eda64edaf71498701eaf58ee6836baaa'
  const reviewUrl = number
    ? `https://admin.shopify.com/store/ikona-development/apps/${apiKey}/admin/professionals/${number}`
    : ''

  return (
    <s-admin-block heading="IKONA Professionals" collapsedSummary={collapsed}>
      {!summary
        ? (
            <s-stack gap="base">
              <s-text>{failed ? 'The professional record could not be read.' : 'Loading the professional record.'}</s-text>
              {failed ? <s-button variant="secondary" onClick={() => setAttempt(value => value + 1)}>Try again</s-button> : null}
            </s-stack>
          )
        : (
            <s-stack gap="base">
              {summary.lines.map(line => (
                <s-text key={line.label}>{line.label}: {line.value}</s-text>
              ))}
              {summary.actionLabel && reviewUrl
                ? <s-button href={reviewUrl} target="_top">{summary.actionLabel}</s-button>
                : null}
            </s-stack>
          )}
    </s-admin-block>
  )
}
