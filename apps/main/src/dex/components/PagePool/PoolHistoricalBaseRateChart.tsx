import { useState } from 'react'
import type { Chain } from '@curvefi/prices-api'
import { type TimeOption, timeOptions } from '@evm-ui/queries/validation/time-option-validation'
import type { Address } from '@primitives/address.utils'
import { maybe } from '@primitives/objects.utils'
import { PoolHistoricalBaseRateChart as HistoricalBaseRateChart } from '@ui/features/pools/PoolHistoricalBaseRateChart'
import { usePoolSnapshots } from '@ui/features/pools/queries/pool-snapshots.query'
import { mapQuery, type QueryProp } from '@ui/features/queries/util'
import { useCurrentDate } from '@ui/hooks/useCurrentDate'
import { TIME_OPTION_MS } from '@ui/lib/time'

export const PoolHistoricalBaseRateChart = ({
  blockchainId,
  poolAddress,
  dailyBaseRate,
  weeklyBaseRate,
  userAddress,
}: {
  blockchainId: Chain | undefined
  poolAddress: Address
  dailyBaseRate: QueryProp<number | null>
  weeklyBaseRate: QueryProp<number | null>
  userAddress: Address | undefined
}) => {
  const [timeOption, setTimeOption] = useState<TimeOption>('1M')
  const end = Math.floor(useCurrentDate('15m').getTime() / 1000)
  const snapshots = usePoolSnapshots({
    blockchainId,
    poolAddress,
    start: end - TIME_OPTION_MS[timeOption] / 1000,
    end,
    unit: 'day',
  })

  return (
    <HistoricalBaseRateChart
      ratePoints={mapQuery(snapshots, snapshots =>
        snapshots
          .toReversed()
          .map(snapshot => ({
            timestamp: snapshot.timestamp,
            dailyBaseRate: maybe(snapshot.baseDailyApr, apr => apr * 100) ?? undefined,
            weeklyBaseRate: maybe(snapshot.baseWeeklyApr, apr => apr * 100) ?? undefined,
          })),
      )}
      dailyBaseRate={dailyBaseRate}
      weeklyBaseRate={weeklyBaseRate}
      timeOption={{ options: timeOptions, activeOption: timeOption, setActiveOption: setTimeOption }}
      userAddress={userAddress}
    />
  )
}
