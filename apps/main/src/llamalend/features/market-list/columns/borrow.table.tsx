import type { LlamaMarketRow } from '@/llamalend/queries/market-list/llama-market-stats'
import { carryAprCellTooltip, CarryAprTooltipContent } from '@/llamalend/tooltips/CarryAprTooltip'
import { collateralValueTooltip } from '@/llamalend/tooltips/CollateralValueTooltip'
import { debtTooltip } from '@/llamalend/tooltips/DebtTooltip'
import { distanceToRangeCellTooltip, DistanceToRangeTooltipContent } from '@/llamalend/tooltips/DistanceToRangeTooltip'
import { equityCellTooltip, EquityTooltipContent } from '@/llamalend/tooltips/EquityTooltip'
import { HealthTooltipContent } from '@/llamalend/tooltips/HealthTooltip'
import { LeverageTooltipContent } from '@/llamalend/tooltips/LeverageTooltip'
import {
  liquidationBufferCellTooltip,
  LiquidationBufferTooltipContent,
} from '@/llamalend/tooltips/LiquidationBufferTooltip'
import { ltvCellTooltip, ltvTooltip } from '@/llamalend/tooltips/LtvTooltip'
import { PnlTooltipContent } from '@/llamalend/tooltips/PnlTooltip'
import { MarketRateType } from '@evm-ui/types/market'
import { maybe } from '@primitives/objects.utils'
import { combineQueries } from '@ui/features/queries/combine'
import { withQuery } from '@ui/features/tables/withQuery'
import { t } from '@ui/lib/i18n'
import { formatToken } from '@ui/lib/tokens'
import {
  BandCountCell,
  CollateralCompositionCell,
  DistanceToRangeCell,
  EquityCell,
  HealthCell,
  LeverageCell,
  LiquidationBufferCell,
  CarryAprCell,
  LtvCell,
  PnlCell,
} from '../cells/BorrowPositionCells'
import { LegacyHealthCell } from '../cells/LegacyHealthCell'
import { PriceCell } from '../cells/PriceCell'
import { withCellTooltip } from '../cells/withCellTooltip'
import {
  getUserBandCount,
  getUserBorrowedUsd,
  getUserCollateralShare,
  getUserCollateralUsd,
  getUserEquityUsd,
  getUserDistanceToRange,
  getUserHealth,
  getUserLeverage,
  getUserLiquidationBuffer,
  getUserCarryApr,
  getUserPnlUsd,
  getUserLegacyHealth,
  getUserPositionLtv,
  getUserYieldMultiplier,
} from '../user-position.utils'
import { MARKET_TITLES } from './column.titles'
import { MarketColumnId } from './columns.enum'
import { defineMarketTable, inGroup } from './market-table'
import { assetsColumn, borrowRateColumn, columnHelper, type MarketTable } from './shared.columns'

const getStatsQuery = ({ positionQueries: { stats } }: LlamaMarketRow) => stats

const getEquityQuery = ({ positionQueries: { equityUsd } }: LlamaMarketRow) => equityUsd

/** The leverage is only shown once we know the position is zap leveraged */
const getLeverageQuery = ({ positionQueries: { stats, isZapLeveraged } }: LlamaMarketRow) =>
  combineQueries([stats, isZapLeveraged], stats => stats)

const getLiquidationBufferTooltip = ({ positionQueries: { stats }, assets }: LlamaMarketRow) =>
  liquidationBufferCellTooltip(
    maybe(stats.data?.positionHealth, ({ liquidationBufferAmount }) =>
      formatToken(liquidationBufferAmount, assets.borrowed.symbol),
    ),
  )

const userBorrowedColumn = columnHelper.accessor(getUserBorrowedUsd, {
  id: MarketColumnId.UserBorrowed,
  header: MARKET_TITLES[MarketColumnId.UserBorrowed],
  cell: PriceCell,
  meta: { type: 'numeric' },
  sortUndefined: 'last',
})

const userCollateralColumn = columnHelper.accessor(getUserCollateralUsd, {
  id: MarketColumnId.UserCollateral,
  header: MARKET_TITLES[MarketColumnId.UserCollateral],
  cell: PriceCell,
  meta: { type: 'numeric' },
  sortUndefined: 'last',
})

const userLtvColumn = columnHelper.accessor(getUserPositionLtv, {
  id: MarketColumnId.UserLtv,
  header: MARKET_TITLES[MarketColumnId.UserLtv],
  cell: withQuery(getStatsQuery, LtvCell),
  meta: { type: 'numeric' },
  sortUndefined: 'last',
})

const userEquityColumn = columnHelper.accessor(getUserEquityUsd, {
  id: MarketColumnId.UserEquity,
  header: MARKET_TITLES[MarketColumnId.UserEquity],
  cell: withQuery(getEquityQuery, EquityCell),
  meta: {
    type: 'numeric',
    tooltip: { title: MARKET_TITLES[MarketColumnId.UserEquity], body: <EquityTooltipContent /> },
  },
  sortUndefined: 'last',
})

const userPnlColumn = columnHelper.accessor(getUserPnlUsd, {
  id: MarketColumnId.UserPnl,
  header: MARKET_TITLES[MarketColumnId.UserPnl],
  cell: withQuery(row => row.positionQueries.pnlUsd, PnlCell),
  meta: { type: 'numeric', tooltip: { title: MARKET_TITLES[MarketColumnId.UserPnl], body: <PnlTooltipContent /> } },
  sortUndefined: 'last',
})

const userLegacyHealthColumn = columnHelper.accessor(getUserLegacyHealth, {
  id: MarketColumnId.UserHealth,
  header: MARKET_TITLES[MarketColumnId.UserHealth],
  cell: withQuery(getStatsQuery, LegacyHealthCell),
  meta: { type: 'numeric' },
  sortUndefined: 'last',
})

const BORROW_TABLE_OPTIONS = {
  testId: 'borrow',
  defaultSort: [{ id: MarketColumnId.UserBorrowed, desc: true }],
  sortQueryField: 'userSortBorrow',
}

export const LEGACY_BORROW_TABLE: MarketTable = defineMarketTable({
  ...BORROW_TABLE_OPTIONS,
  storageKey: 'my-borrow-positions',
  deprecatedVariants: [MarketRateType.Borrow], // used for the v9 -> v10 migration, this will be removed in the future
  columns: columnHelper.columns([
    assetsColumn,
    ...inGroup(t`Borrow`, [
      userBorrowedColumn,
      userCollateralColumn,
      borrowRateColumn,
      userLtvColumn,
      userEquityColumn,
      userPnlColumn,
      userLegacyHealthColumn,
    ]),
  ]),
})

export const BORROW_TABLE: MarketTable = defineMarketTable({
  ...BORROW_TABLE_OPTIONS,
  storageKey: 'user-borrow-positions',
  deprecatedVariants: [],
  columns: columnHelper.columns([
    assetsColumn,
    ...inGroup(t`Borrow`, [
      { ...userEquityColumn, cell: withQuery(getEquityQuery, withCellTooltip(equityCellTooltip, EquityCell)) },
      userPnlColumn,
      { ...userBorrowedColumn, header: t`Total debt`, meta: { ...userBorrowedColumn.meta, tooltip: debtTooltip() } },
      {
        ...userCollateralColumn,
        header: t`Collateral`,
        meta: { ...userCollateralColumn.meta, defaultHidden: true, tooltip: collateralValueTooltip() },
      },
      {
        ...userLtvColumn,
        header: t`LTV ratio`,
        cell: withQuery(getStatsQuery, withCellTooltip(ltvCellTooltip, LtvCell)),
        meta: { ...userLtvColumn.meta, defaultHidden: true, tooltip: ltvTooltip() },
      },
      borrowRateColumn,
      columnHelper.accessor(getUserHealth, {
        id: MarketColumnId.UserHealth,
        header: MARKET_TITLES[MarketColumnId.UserHealth],
        cell: withQuery(getStatsQuery, HealthCell),
        meta: {
          type: 'numeric',
          tooltip: { title: MARKET_TITLES[MarketColumnId.UserHealth], body: <HealthTooltipContent /> },
        },
        sortUndefined: 'last',
      }),
      columnHelper.accessor(getUserDistanceToRange, {
        id: MarketColumnId.UserDistanceToRange,
        header: MARKET_TITLES[MarketColumnId.UserDistanceToRange],
        cell: withQuery(getStatsQuery, withCellTooltip(distanceToRangeCellTooltip, DistanceToRangeCell)),
        meta: {
          type: 'numeric',
          unit: 'percentage',
          tooltip: {
            title: MARKET_TITLES[MarketColumnId.UserDistanceToRange],
            body: <DistanceToRangeTooltipContent />,
          },
          defaultHidden: true,
        },
        sortUndefined: 'last',
      }),
      columnHelper.accessor(getUserLiquidationBuffer, {
        id: MarketColumnId.UserLiquidationBuffer,
        header: MARKET_TITLES[MarketColumnId.UserLiquidationBuffer],
        cell: withQuery(getStatsQuery, withCellTooltip(getLiquidationBufferTooltip, LiquidationBufferCell)),
        meta: {
          type: 'numeric',
          unit: 'percentage',
          tooltip: {
            title: MARKET_TITLES[MarketColumnId.UserLiquidationBuffer],
            body: <LiquidationBufferTooltipContent />,
          },
          defaultHidden: true,
        },
        sortUndefined: 'last',
      }),
      columnHelper.accessor(getUserLeverage, {
        id: MarketColumnId.UserLeverage,
        header: MARKET_TITLES[MarketColumnId.UserLeverage],
        cell: withQuery(getLeverageQuery, LeverageCell),
        meta: {
          type: 'numeric',
          tooltip: { title: MARKET_TITLES[MarketColumnId.UserLeverage], body: <LeverageTooltipContent /> },
          defaultHidden: true,
        },
        sortUndefined: 'last',
      }),
      columnHelper.accessor(getUserCarryApr, {
        id: MarketColumnId.UserCarryApr,
        header: MARKET_TITLES[MarketColumnId.UserCarryApr],
        cell: withQuery(
          getStatsQuery,
          withCellTooltip(
            row => carryAprCellTooltip({ hasYieldMultiple: getUserYieldMultiplier(row) != null }),
            CarryAprCell,
          ),
        ),
        meta: {
          type: 'numeric',
          unit: 'percentage',
          tooltip: { title: MARKET_TITLES[MarketColumnId.UserCarryApr], body: <CarryAprTooltipContent /> },
          defaultHidden: true,
        },
        sortUndefined: 'last',
      }),
      columnHelper.accessor(getUserBandCount, {
        id: MarketColumnId.UserBandCount,
        header: MARKET_TITLES[MarketColumnId.UserBandCount],
        cell: withQuery(getStatsQuery, BandCountCell),
        meta: { type: 'numeric', defaultHidden: true },
        sortUndefined: 'last',
      }),
      columnHelper.accessor(getUserCollateralShare, {
        id: MarketColumnId.UserCollateralComposition,
        header: MARKET_TITLES[MarketColumnId.UserCollateralComposition],
        cell: withQuery(getStatsQuery, CollateralCompositionCell),
        meta: { type: 'numeric', unit: 'percentage', defaultHidden: true },
        sortUndefined: 'last',
      }),
    ]),
  ]),
})
