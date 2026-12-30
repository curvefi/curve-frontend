import { getSnapshots, Snapshot } from '@curvefi/prices-api/llamalend'
import type { ContractQuery } from '@evm-ui/queries/query-types'
import { NoRetryError, queryFactory } from '@ui/features/queries/factory'
import { fetchDailySnapshotHistory } from '@ui/features/queries/time-series-history.query'
import { TIME_OPTION_MS } from '@ui/lib/time'
import { contractValidationSuite } from '@ui/lib/validation/contract-validation'
import type { TimeOption } from '@ui/lib/validation/time-option-validation'
import { type FieldsOf } from '@ui/lib/validation/types'

export type LendingSnapshot = Snapshot
type Query = ContractQuery & { timeOption?: TimeOption; limit?: number }
type QueryParams = FieldsOf<Query>

export const { useQuery: useLendingSnapshots } = queryFactory({
  queryKey: ({ contractAddress, blockchainId, timeOption = '1M', limit }: QueryParams) =>
    ({ name: 'lendingSnapshots', version: 6, blockchainId, contractAddress, timeOption, limit }) as const,
  queryFn: async (
    { blockchainId, contractAddress, timeOption = '1M', limit }: Query,
    options,
  ): Promise<LendingSnapshot[]> => {
    const now = Date.now()
    const response = await NoRetryError.catch404(async () =>
      // A limit requests the latest snapshots directly; otherwise fetch the full selected range in chunks.
      limit
        ? getSnapshots(blockchainId, contractAddress, { agg: 'day', fetch_on_chain: true, limit }, options)
        : fetchDailySnapshotHistory({
            range: { start: Math.floor((now - TIME_OPTION_MS[timeOption]) / 1000), end: Math.floor(now / 1000) },
            fetchSnapshots: (range, fetchOnChain) =>
              getSnapshots(
                blockchainId,
                contractAddress,
                { agg: 'day', fetch_on_chain: fetchOnChain, ...range },
                options,
              ),
          }),
    )
    return response.toReversed() // prices API returns snapshots newest first
  },
  validationSuite: contractValidationSuite,
  category: 'global.snapshots',
})
