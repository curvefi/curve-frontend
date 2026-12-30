import type { UserContractQuery } from '@evm-ui/queries/query-types'
import type { Hex } from '@primitives/address.utils'
import { retry } from '@primitives/promise.utils'
import { NoRetryError, type QueryFnOptions } from '@ui/features/queries/factory'

/** Transactions of the user's position that the prices API hasn't confirmed yet, by chain, controller and user. */
const pendingTxs = new Map<string, Set<Hex>>()

const getPendingKey = ({ blockchainId, contractAddress, userAddress }: UserContractQuery) =>
  `${blockchainId}:${contractAddress}:${userAddress}`

export const addPendingTx = (params: UserContractQuery, txHash: Hex) =>
  pendingTxs.set(getPendingKey(params), new Set([...(pendingTxs.get(getPendingKey(params)) ?? []), txHash]))

const IMPORT_RETRIES = 5
const IMPORT_RETRY_DELAY_MS = 2000

/**
 * Every fetch sends the pending transactions through `new_tx`, so no fetch shows the history without them.
 * The prices API may not see a transaction yet right after it, so we poll until it is imported.
 */
export async function fetchWithPendingTxs<T extends { newTxImported: boolean }>(
  params: UserContractQuery,
  fetchEvents: (txHash?: Hex) => Promise<T>,
  { signal }: QueryFnOptions,
) {
  const pending = pendingTxs.get(getPendingKey(params)) ?? new Set<Hex>()
  let events: T | undefined
  for (const txHash of pending) {
    events = await retry(() => fetchEvents(txHash), {
      signal,
      retries: IMPORT_RETRIES,
      delay: () => IMPORT_RETRY_DELAY_MS,
      until: ({ newTxImported }) => newTxImported,
      shouldRetry: () => false, // failed requests are retried by the query
    })
    if (!events.newTxImported) throw new NoRetryError(`The prices API has not imported transaction ${txHash}`)
    pending.delete(txHash)
  }
  return events ?? (await fetchEvents())
}
