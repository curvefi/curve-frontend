import { usePoolGaugeStatus } from '@/dex/queries/pool-gauge-status.query'
import { usePoolRewardsApy } from '@/dex/queries/pool-rewards-apy.query'
import { useUserPoolBoostQuery } from '@/dex/queries/user-pool-boost.query'
import type { UserPoolParams } from '@evm-ui/queries/query-types'
import { maybes } from '@primitives/objects.utils'
import { combineQueries } from '@ui/features/queries/combine'
import { mapQuery, q } from '@ui/features/queries/util'

export const useStakingApr = (params: UserPoolParams) => {
  const gaugeStatus = usePoolGaugeStatus(params)
  const { crv } = usePoolRewardsApy(params)

  const boost = useUserPoolBoostQuery(params)
  const showBoost = boost.data === undefined ? boost.isLoading || !!boost.error : boost.data !== null

  const baseApr = mapQuery(crv, rates => rates?.[0])
  const currentApr = showBoost
    ? combineQueries([baseApr, boost], (base, boost) => maybes([base, boost], (base, boost) => base * +boost))
    : baseApr

  return {
    gaugeStatus,
    crvApr: gaugeStatus.data === 'inactive' ? mapQuery(gaugeStatus, () => 0) : currentApr,
    boost: showBoost ? q(boost) : undefined,
  }
}
