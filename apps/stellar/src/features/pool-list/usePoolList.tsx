import { useCallback } from 'react'
import { usePoolCampaigns } from '@/stellar/features/campaigns/usePoolCampaigns'
import { asStellarContract } from '@/stellar/features/connect-wallet/address'
import { STELLAR_NETWORKS } from '@/stellar/lib/networks'
import type { NetworkQuery } from '@/stellar/queries/query-types'
import { StellarPages } from '@/stellar/routes/routes'
import { FetchError } from '@primitives/fetch.utils'
import { useLitePoolList } from '@ui/features/pool-list/queries/lite-pool-list.query'
import type { PoolRow } from '@ui/features/pool-list/types'
import { getPoolRates, isActiveLitePool, litePoolToRowData } from '@ui/features/pool-list/utils'
import { constQ, useMappedQuery } from '@ui/features/queries/util'
import { useCreatedPools } from '@ui/features/storage/useSessionStorage'

export function usePoolList({ network, activePoolsFilter }: NetworkQuery & { activePoolsFilter: boolean }) {
  const { chainId } = STELLAR_NETWORKS[network]
  const { data, isLoading, error, isFetching, refetch: refetchList } = useLitePoolList({ chainId })
  const [createdPools] = useCreatedPools(network)
  const unlistedPools = createdPools.filter(
    address => !data?.pools.some(pool => pool.chainId === chainId && pool.address === address),
  )
  const {
    data: campaigns,
    isLoading: campaignsLoading,
    error: campaignsError,
    refetch: refetchCampaigns,
  } = usePoolCampaigns({ network })
  const query = useMappedQuery(
    { data, isLoading: isLoading || campaignsLoading, error: error ?? campaignsError },
    useCallback(
      ({ pools }): PoolRow[] =>
        pools
          .map(litePoolToRowData)
          .filter(pool => !activePoolsFilter || isActiveLitePool(pool))
          .map(pool => ({
            ...pool,
            ...getPoolRates(pool, campaigns[pool.address]),
            chainId,
            blockchainId: network,
            campaigns: campaigns[pool.address],
            userPosition: undefined,
            hasVyperVulnerability: undefined,
            url: StellarPages.pool({ network, pool: asStellarContract(pool.address) }),
          })),
      [activePoolsFilter, chainId, network, campaigns],
    ),
  )

  const refetch = () => Promise.all([refetchList(), refetchCampaigns()])
  if (error instanceof FetchError && error.status === 404 && network === 'stellar') {
    // todo: remove after stellar is implemented in the backend, for now let's just return an empty list.
    return { unlistedPools, query: constQ([]), isFetching, refetch, pageCount: 0 }
  }
  return { unlistedPools, query, isFetching, refetch, pageCount: 1 }
}
