const queues = new Map<string, Promise<unknown>>()

/** One mutation at a time for a basket, so two requests cannot apply different quantities to the same cart. */
export function queueBasket<T>(key: string, task: () => Promise<T>): Promise<T> {
  const previous = queues.get(key) ?? Promise.resolve()
  const current = previous.then(task, task)
  queues.set(key, current.then(() => undefined, () => undefined))
  return current
}
