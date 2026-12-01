import { describe, expect, it } from 'vitest'
import { queueBasket } from '../../server/services/shopify/basket-lock'

describe('basket mutation queue', () => {
  it('runs changes for one basket in order and lets another basket proceed', async () => {
    const order: string[] = []
    let releaseFirst = () => {}
    const first = queueBasket('cart-a', () => new Promise<void>((resolve) => {
      order.push('start-a')
      releaseFirst = () => {
        order.push('end-a')
        resolve()
      }
    }))
    const second = queueBasket('cart-a', async () => {
      order.push('start-a2')
    })
    const other = queueBasket('cart-b', async () => {
      order.push('start-b')
    })
    await other
    expect(order).toEqual(['start-a', 'start-b'])
    releaseFirst()
    await first
    await second
    expect(order).toEqual(['start-a', 'start-b', 'end-a', 'start-a2'])
  })
})
