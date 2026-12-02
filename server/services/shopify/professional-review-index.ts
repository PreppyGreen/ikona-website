import { PROFESSIONAL_APPLICATION_STATUSES, type ProfessionalApplicationStatus, type StoredProfessionalApplication } from '../../../shared/shopify/professional-application'
import { PROFESSIONAL_REVIEW_TYPE, reviewHandle, reviewIndexMutation } from '../../../shared/shopify/professional-review'
import { ShopifyRequestError } from '../../../shared/shopify/errors'

const READ_REVIEW_INDEX = `
  query ReviewIndex($handle: MetaobjectHandleInput!) {
    metaobjectByHandle(handle: $handle) {
      fields { key value }
    }
  }
`

const UPSERT_REVIEW_INDEX = `
  mutation UpsertReviewIndex($handle: MetaobjectHandleInput!, $metaobject: MetaobjectUpsertInput!) {
    metaobjectUpsert(handle: $handle, metaobject: $metaobject) {
      metaobject { id }
      userErrors { field message }
    }
  }
`

/**
 * Creates or aligns one customer's review index. It does not list customers.
 * A matching record is left unchanged, so notes, audit history, and the submission time stay in place.
 */
export async function ensureReviewIndex(input: {
  customerNumber: string
  application: StoredProfessionalApplication
  request: <T>(query: string, variables?: Record<string, unknown>) => Promise<T>
}): Promise<'saved' | 'incomplete'> {
  try {
    const existing = await input.request<{ metaobjectByHandle: { fields: Array<{ key: string, value: string | null }> } | null }>(READ_REVIEW_INDEX, {
      handle: { type: PROFESSIONAL_REVIEW_TYPE, handle: reviewHandle(input.customerNumber) },
    })
    const stored = existing.metaobjectByHandle?.fields.find(field => field.key === 'status')?.value ?? null
    const existingStatus = PROFESSIONAL_APPLICATION_STATUSES.find((status): status is ProfessionalApplicationStatus => status === stored) ?? null
    if (existing.metaobjectByHandle && existingStatus === null) {
      return 'incomplete'
    }
    const mutation = reviewIndexMutation({
      customerNumber: input.customerNumber,
      application: input.application,
      existingStatus: existing.metaobjectByHandle ? existingStatus : null,
    })
    if (mutation.action === 'skip') {
      return 'saved'
    }
    const written = await input.request<{ metaobjectUpsert: { metaobject: { id: string } | null, userErrors: Array<{ message: string }> } }>(UPSERT_REVIEW_INDEX, {
      handle: { type: PROFESSIONAL_REVIEW_TYPE, handle: reviewHandle(input.customerNumber) },
      metaobject: { fields: mutation.fields },
    })
    if (written.metaobjectUpsert.userErrors.length > 0 || !written.metaobjectUpsert.metaobject) {
      return 'incomplete'
    }
    return 'saved'
  }
  catch (error) {
    if (error instanceof ShopifyRequestError) {
      return 'incomplete'
    }
    throw error
  }
}
