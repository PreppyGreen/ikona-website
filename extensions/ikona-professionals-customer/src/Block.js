/**
 * Shopify Admin customer-details block.
 * This file is the extension source. It is not installed on the development store.
 * The local preview of the same fields is /admin/professionals/block.
 */
const CUSTOMER_GID = /^gid:\/\/shopify\/Customer\/(\d{1,20})$/

export function professionalBlockPath(customerId) {
  const match = CUSTOMER_GID.exec(customerId)
  if (!match) {
    return null
  }
  return `/api/admin/professionals/${match[1]}`
}

export async function loadProfessionalBlock(customerId, sessionToken, fetchImpl = fetch) {
  const path = professionalBlockPath(customerId)
  if (!path || typeof sessionToken !== 'string' || sessionToken.length === 0) {
    return { ok: false, message: 'The application could not be read.' }
  }
  const response = await fetchImpl(path, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${sessionToken}`,
    },
  })
  if (!response.ok) {
    return { ok: false, message: 'The application could not be read.' }
  }
  return { ok: true, detail: await response.json() }
}
