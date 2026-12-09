import { toActivityRow as toBorrowRow } from '@/llamalend/features/market-activity/hooks/useMarketActivityBorrowEventsTable'
import { getMarkets as getMintMarkets } from '@curvefi/prices-api/crvusd'
import { getMarketCollateralEvents } from '@curvefi/prices-api/lending'
import { getAllMarkets } from '@curvefi/prices-api/llamalend'
import { getAllPoolTrades, listPools } from '@curvefi/prices-api/pools'
import { toActivityRow as toSwapRow } from '@ui/features/pools/pool-activity/hooks/usePoolActivitySwapsTable'
import { queryFactory } from '@ui/features/queries/factory'
import type { ActivityRow } from '@ui/features/tables/activity-table/types'
import { t } from '@ui/lib/i18n'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

/** shortcut: Ethereum only and the busiest pools and markets, since the API has no feed across all of them; add chains when it does. */
const POOLS = 10
const MARKETS = 6
const PER_SOURCE = 20 // the collateral events endpoint rejects more than 20

export type LiveProduct = 'dex' | 'crvusd' | 'lending'
export type LiveKind = 'swap' | 'borrow' | 'repay' | 'liquidation' | 'collateral'
export type LiveActivityRow = ActivityRow & { product: LiveProduct; kind: LiveKind; where: string }

const kindOf = (label: string): LiveKind =>
  label.startsWith('Liquidation')
    ? 'liquidation'
    : /Borrow|Leverage/.test(label)
      ? 'borrow'
      : /Repay|Deleverage|Close/.test(label)
        ? 'repay'
        : 'collateral'

/** Settled sources still count when one fails: a flaky market should not blank the feed. */
const settled = async <T>(promises: Promise<T[]>[]) =>
  (await Promise.allSettled(promises)).flatMap(x => (x.status === 'fulfilled' ? x.value : []))

const getLiveActivity = async (): Promise<LiveActivityRow[]> => {
  const [{ pools }, mint, lend] = await Promise.all([
    listPools({ chainId: 1, sortBy: 'volume', sortDirection: 'desc', pagination: POOLS }),
    getMintMarkets('ethereum', { per_page: 100 }),
    getAllMarkets({ per_page: 100 }),
  ])
  const swaps = pools.map(async pool =>
    (await getAllPoolTrades({ blockchainId: 'ethereum', poolAddress: pool.address, perPage: PER_SOURCE })).trades.map(
      (trade): LiveActivityRow => ({ ...toSwapRow(trade), product: 'dex', kind: 'swap', where: pool.name }),
    ),
  )
  const mintEvents = mint
    .toSorted((a, b) => b.borrowedUsd - a.borrowedUsd)
    .slice(0, MARKETS)
    .map(async market => {
      const { events } = await getMarketCollateralEvents({
        endpoint: 'crvusd',
        blockchainId: 'ethereum',
        controller: market.address,
        perPage: PER_SOURCE,
      })
      return events.map((event): LiveActivityRow => {
        const row = toBorrowRow({
          ...event,
          collateralToken: market.collateralToken,
          borrowToken: market.stablecoinToken,
        })
        return { ...row, product: 'crvusd', kind: kindOf(row.action.label), where: t`${market.name} mint market` }
      })
    })
  const lendEvents = (lend.ethereum ?? [])
    .toSorted((a, b) => b.totalDebtUsd - a.totalDebtUsd)
    .slice(0, MARKETS)
    .map(async market => {
      const { events } = await getMarketCollateralEvents({
        endpoint: 'lending',
        blockchainId: 'ethereum',
        controller: market.controller,
        perPage: PER_SOURCE,
      })
      return events.map((event): LiveActivityRow => {
        const row = toBorrowRow({
          ...event,
          collateralToken: market.collateralToken,
          borrowToken: market.borrowedToken,
        })
        return { ...row, product: 'lending', kind: kindOf(row.action.label), where: market.name }
      })
    })
  const rows = await settled([...swaps, ...mintEvents, ...lendEvents])
  return rows.toSorted((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
}

export const { useQuery: useLiveActivity } = queryFactory({
  category: 'analytics.chart',
  queryKey: () => ({ name: 'live-activity' }) as const,
  queryFn: getLiveActivity,
  validationSuite: EmptyValidationSuite,
})
