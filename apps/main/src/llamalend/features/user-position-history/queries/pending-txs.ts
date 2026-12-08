import type { UserContractQuery } from '@evm-ui/queries/query-types'
import type { Hex } from '@primitives/address.utils'
import { assert } from '@primitives/objects.utils'

/** Transactions of the user's position that the prices API hasn't confirmed yet, by chain, controller and user. */
const pendingTxs = new Map<string, Set<Hex>>()

const getPendingKey = ({ blockchainId, contractAddress, userAddress }: UserContractQuery) =>
  `${blockchainId}:${contractAddress}:${userAddress}`

export const addPendingTx = (params: UserContractQuery, txHash: Hex) =>
  pendingTxs.set(getPendingKey(params), new Set([...(pendingTxs.get(getPendingKey(params)) ?? []), txHash]))

/**
 * Every fetch sends the pending transactions through `new_tx`, so no fetch shows the history without them.
 * The prices API may not see a transaction yet right after it, so a missing import fails and the query retries it.
 */
export async function fetchWithPendingTxs<T extends { newTxImported: boolean }>(
  params: UserContractQuery,
  fetch: (txHash?: Hex) => Promise<T>,
) {
  const pending = pendingTxs.get(getPendingKey(params)) ?? new Set<Hex>()
  let events: T | undefined
  for (const txHash of pending) {
    events = await fetch(txHash)
    assert(events.newTxImported, `The prices API has not imported transaction ${txHash}`)
    pending.delete(txHash)
  }
  return events ?? (await fetch())
}
