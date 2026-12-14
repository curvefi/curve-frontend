import { stellarAddressDisplay } from '@/stellar/features/connect-wallet/address'
import { STELLAR_NETWORKS, type StellarNetwork } from '@/stellar/lib/networks'
import type { V2PoolDetails } from '@curvefi/prices-api/pools'
import type { CampaignRewards } from '@ui/features/campaigns/types'
import { getYieldBreakdown } from '@ui/features/pools/yield-breakdown/yield-breakdown.utils'
import { constQ, mapQuery, type QueryProp } from '@ui/features/queries/util'

export const getStellarYieldBreakdown = ({
  network,
  apiPool,
  campaigns,
}: {
  network: StellarNetwork
  apiPool: QueryProp<V2PoolDetails>
  campaigns: QueryProp<CampaignRewards[]>
}) => {
  const { chainId, isLite } = STELLAR_NETWORKS[network]
  return getYieldBreakdown({
    chainId,
    blockchainId: network,
    addressDisplay: stellarAddressDisplay,
    base: isLite
      ? constQ(null) // Like EVM lite networks, the lite API has no base APR data.
      : mapQuery(apiPool, pool => ({ day: pool.baseDailyApr ?? null, week: pool.baseWeeklyApr ?? null })),
    rewards: constQ([]), // Stellar has no gauge rewards; its incentive APRs come from campaigns.
    campaigns,
  })
}
