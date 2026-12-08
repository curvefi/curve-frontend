import { maxBy } from 'lodash'
import type { Chain } from '@curvefi/prices-api'
import type { V2PoolDetails } from '@curvefi/prices-api/pools'
import type { Address } from '@primitives/address.utils'
import { processApiLiquidity } from '@ui/features/pools/liquidity-density/liquidity-density'
import { pairOraclePrice } from '@ui/features/pools/liquidity-density/pool-oracle-price'
import type { LiquidityPair } from '@ui/features/pools/liquidity-density/types'
import { usePoolMetadata } from '@ui/features/pools/queries/pool-metadata.query'
import { usePoolSnapshots } from '@ui/features/pools/queries/pool-snapshots.query'
import { useCombinedQueries } from '@ui/features/queries/combine'
import { mapQuery, type QueryProp } from '@ui/features/queries/util'

export const useApiLiquidityDensity = (
  {
    blockchainId,
    poolAddress,
    pool,
    pair,
  }: { blockchainId: Chain | undefined; poolAddress: Address; pool: QueryProp<V2PoolDetails>; pair: LiquidityPair },
  enabled?: boolean,
) => {
  const metadata = usePoolMetadata({ blockchainId, poolAddress }, enabled)
  const snapshots = usePoolSnapshots({ blockchainId, poolAddress }, enabled)

  return {
    metadata,
    profile: useCombinedQueries([pool, metadata, snapshots], (pool, metadata, snapshots) =>
      processApiLiquidity(pool, metadata, snapshots, pair),
    ),
    oraclePrice: mapQuery(snapshots, snapshots =>
      // Snapshot oracles use 18-decimal contract units.
      pairOraclePrice(
        maxBy(snapshots, 'timestamp')?.priceOracle?.map(price => price / 10 ** 18),
        pair,
      ),
    ),
  }
}
