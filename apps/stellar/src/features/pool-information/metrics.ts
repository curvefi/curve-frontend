import type { V2PoolDetails } from '@curvefi/prices-api/pools'
import { maybes } from '@primitives/objects.utils'
import type { PoolInformationMetricsProps } from '@ui/features/pools/PoolInformationMetrics'
import { mapQuery, type QueryProp } from '@ui/features/queries/util'
import { decimal, decimalPercent } from '@ui/lib/decimal'

export const getMetrics = (apiPool: QueryProp<V2PoolDetails>): PoolInformationMetricsProps => ({
  liquidityUtilization: mapQuery(apiPool, pool =>
    maybes([pool.tradingVolume24h, pool.tvlUsd].map(decimal), decimalPercent),
  ),
})
