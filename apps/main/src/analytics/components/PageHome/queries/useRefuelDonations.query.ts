import { getRefuelDailyDonations, getRefuelPools } from '@curvefi/prices-api/refuel'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

/** shortcut: one request per pool on Ethereum only; ask the API for a chain-wide daily endpoint before shipping. */
const getRefuelDonations = async () => {
  const { pools } = await getRefuelPools('ethereum')
  const perPool = await Promise.all(
    pools.map(({ address }) => getRefuelDailyDonations({ blockchainId: 'ethereum', poolAddress: address })),
  )
  const byDay: Record<number, { time: number; totalUsd: number; count: number }> = {}
  perPool
    .flatMap(({ data }) => data)
    .forEach(({ timestamp, totalUsd, count }) => {
      const day = (byDay[timestamp] ??= { time: timestamp, totalUsd: 0, count: 0 })
      day.totalUsd += totalUsd
      day.count += count
    })
  return Object.values(byDay).toSorted((a, b) => a.time - b.time)
}

export const { useQuery: useRefuelDonations } = queryFactory({
  category: 'analytics.chart',
  queryKey: () => ({ name: 'refuel-daily-donations', chain: 'ethereum' }) as const,
  queryFn: getRefuelDonations,
  validationSuite: EmptyValidationSuite,
})
