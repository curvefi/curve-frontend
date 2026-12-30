import { getYield, type Yield } from '@curvefi/prices-api/savings'
import { addMovingAverages } from '@ui/features/charts/chart.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { TIME_OPTION_MS } from '@ui/lib/time'
import { timeOptionValidationSuite, type TimeOption } from '@ui/lib/validation/time-option-validation'

export type ScrvUsdYieldWithAverages = Yield & { proj_apy_7d_avg: number; proj_apy_total_avg: number }

export const { useQuery: useScrvUsdYield } = queryFactory({
  queryKey: ({ timeOption }: { timeOption: TimeOption }) => ({ name: 'scrvUsd.getYield', timeOption }) as const,
  queryFn: async (params: { timeOption: TimeOption }, options) => {
    const aggNumbers: Record<TimeOption, number> = { '1M': 4, '6M': 16, '1Y': 32 }
    const timeUnit: Record<TimeOption, string> = { '1M': 'hour', '6M': 'hour', '1Y': 'hour' }

    const startTimestamp = Math.floor((Date.now() - TIME_OPTION_MS[params.timeOption]) / 1000)
    const endTimestamp = Math.floor(Date.now() / 1000)

    const data = await getYield(
      aggNumbers[params.timeOption],
      timeUnit[params.timeOption],
      startTimestamp,
      endTimestamp,
      options,
    )

    if (!data) {
      return []
    }

    const enriched = addMovingAverages(
      data,
      item => item.apyProjected,
      item => new Date(item.timestamp).getTime(),
    )

    return enriched.map(({ movingAverage, totalAverage, ...item }) => ({
      ...item,
      proj_apy_7d_avg: movingAverage,
      proj_apy_total_avg: totalAverage,
    })) as ScrvUsdYieldWithAverages[]
  },
  validationSuite: timeOptionValidationSuite,
  category: 'savings.stats',
})
