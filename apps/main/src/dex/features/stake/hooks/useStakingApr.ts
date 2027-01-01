import { usePoolGaugeStatus } from '@/dex/queries/pool-gauge-status.query'
import { usePoolRewardsApy } from '@/dex/queries/pool-rewards-apy.query'
import { useUserPoolBoostQuery } from '@/dex/queries/user-pool-boost.query'
import type { UserPoolParams } from '@evm-ui/queries/query-types'
import { maybes } from '@primitives/objects.utils'
import { combineQueryState } from '@ui/features/queries/combine'
import { mapQuery, q } from '@ui/features/queries/util'
import { decimal, decimalMultiply, ZERO } from '@ui/lib/decimal'

export const useStakingApr = (params: UserPoolParams) => {
  const gaugeStatus = usePoolGaugeStatus(params)
  const { crv } = usePoolRewardsApy(params)
  const boost = useUserPoolBoostQuery(params)
  const baseApr = decimal(crv.data?.[0])
  return {
    gaugeStatus,
    crvApr:
      gaugeStatus.data === 'inactive'
        ? mapQuery(gaugeStatus, () => ZERO)
        : q({ data: maybes([baseApr, boost.data], decimalMultiply) ?? baseApr, ...combineQueryState(crv, boost) }),
    boost: q(boost),
  }
}
