import type { UserContractQuery } from '@evm-ui/queries/query-types'
import type { Hex } from '@primitives/address.utils'
import { retry } from '@primitives/promise.utils'
import { NoRetryError } from '@ui/features/queries/factory'

/** Transactions of the user's position that the prices API hasn't confirmed yet, by chain, controller and user. */
const pendingTxs = new Map<string, Set<Hex>>()

const getPendingKey = ({ blockchainId, contractAddress, userAddress }: UserContractQuery) =>
  `${blockchainId}:${contractAddress}:${userAddress}`

export const addPendingTx = (params: UserContractQuery, txHash: Hex) =>
  pendingTxs.set(getPendingKey(params), new Set([...(pendingTxs.get(getPendingKey(params)) ?? []), txHash]))

const IMPORT_RETRIES = 5
const IMPORT_RETRY_DELAY_MS = 2000

/** Polled in `fetchWithPendingTxs`, so the query doesn't retry it once the polling gives up */
class TxNotImportedError extends NoRetryError {}

/**
 * Every fetch sends the pending transactions through `new_tx`, so no fetch shows the history without them.
 * The prices API may not see a transaction yet right after it, so we poll until it is imported.
 */
export async function fetchWithPendingTxs<T extends { newTxImported: boolean }>(
  params: UserContractQuery,
  fetch: (txHash?: Hex) => Promise<T>,
) {
  const pending = pendingTxs.get(getPendingKey(params)) ?? new Set<Hex>()
  let events: T | undefined
  for (const txHash of pending) {
    events = await retry(
      async () => {
        const result = await fetch(txHash)
        if (!result.newTxImported) throw new TxNotImportedError(`The prices API has not imported transaction ${txHash}`)
        return result
      },
      {
        retries: IMPORT_RETRIES,
        delay: () => IMPORT_RETRY_DELAY_MS,
        shouldRetry: error => error instanceof TxNotImportedError,
      },
    )
    pending.delete(txHash)
  }
  return events ?? (await fetch())
}
