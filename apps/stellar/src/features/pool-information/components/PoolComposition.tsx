import { LiquidityDensityChart } from '@/stellar/features/liquidity-density/LiquidityDensityChart'
import type { usePoolComposition } from '@/stellar/features/pool-information/hooks/usePoolComposition'
import { STELLAR_NETWORKS } from '@/stellar/lib/networks'
import type { PoolQuery } from '@/stellar/queries/query-types'
import type { V2PoolDetails } from '@curvefi/prices-api/pools'
import { PoolCompositionCard } from '@ui/features/pools/PoolCompositionCard'
import type { QueryProp } from '@ui/features/queries/util'

export const PoolComposition = ({
  network,
  pool,
  apiPool,
  composition,
}: PoolQuery & { apiPool: QueryProp<V2PoolDetails>; composition: ReturnType<typeof usePoolComposition> }) => (
  <PoolCompositionCard {...composition}>
    {!STELLAR_NETWORKS[network].isLite && (
      <LiquidityDensityChart key={pool} network={network} pool={pool} apiPool={apiPool} />
    )}
  </PoolCompositionCard>
)
