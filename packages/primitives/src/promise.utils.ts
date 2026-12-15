/** Combines abort signals, falling back to AbortController when AbortSignal.any is unavailable. */
export const anySignal = (signals: AbortSignal[]): AbortSignal => {
  if (typeof AbortSignal.any === 'function') return AbortSignal.any(signals)
  const controller = new AbortController()
  signals.forEach(signal =>
    controller.signal.aborted || signal.aborted
      ? controller.abort(signal.reason)
      : signal.addEventListener('abort', () => controller.abort(signal.reason), { signal: controller.signal }),
  )
  return controller.signal
}

export const handleTimeout = async <T>(promise: Promise<T>, ms: number, message?: string): Promise<T> => {
  let id: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>(
    (_, reject) => (id = setTimeout(() => reject(new Error(message || `Promise timed out after ${ms}ms`)), ms)),
  )
  return await Promise.race([promise, timeout]).finally(() => clearTimeout(id))
}

const getAbortError = (signal: AbortSignal) =>
  signal.reason instanceof Error ? signal.reason : new Error('Request aborted')

export const sleep = (ms: number, signal?: AbortSignal) => {
  if (signal?.aborted) return Promise.reject(getAbortError(signal))

  return new Promise<void>((resolve, reject) => {
    const id = setTimeout(resolve, ms)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(id)
        reject(getAbortError(signal))
      },
      { once: true },
    )
  })
}

/** Waits for a callback to return a truthy value, polling at specified intervals, with a timeout. */
export const waitFor = async (
  callback: () => unknown,
  { timeout, step = 1000, message }: { timeout: number; message?: string; step?: number },
) => {
  const waitUntil = async () => {
    while (!(await callback())) await sleep(step)
  }
  await handleTimeout<void>(waitUntil(), timeout, message)
}

export type RetryOptions<T = unknown> = {
  retries: number
  delay: (attempt: number) => number
  shouldRetry: (error: unknown) => boolean
  until?: (result: T) => boolean
  signal?: AbortSignal
  timeout?: number
  timeoutMessage?: string
}

export async function retry<T>(
  fn: () => Promise<T>,
  { retries, delay, shouldRetry, until, signal, timeout, timeoutMessage }: RetryOptions<T>,
) {
  for (let attempt = 0; ; attempt++) {
    try {
      const promise = fn()
      const result = await (timeout == null ? promise : handleTimeout(promise, timeout, timeoutMessage))
      if (attempt >= retries || !until || until(result)) return result
    } catch (error) {
      if (signal?.aborted) throw getAbortError(signal)
      if (attempt >= retries || !shouldRetry(error)) throw error
    }
    await sleep(delay(attempt), signal)
  }
}
