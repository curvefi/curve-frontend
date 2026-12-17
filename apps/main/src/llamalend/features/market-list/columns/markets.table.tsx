import { sumCollateralYields } from '@/llamalend/collateral-yields'
import { NetBorrowAprTooltipContent } from '@/llamalend/tooltips/NetBorrowAprTooltip'
import { TotalSupplyApyTooltipContent } from '@/llamalend/tooltips/SupplyApyTooltip'
import { maxLeverageTooltip } from '@/llamalend/tooltips/MaxLeverageTooltip'
import { maxLtvTooltip } from '@/llamalend/tooltips/MaxLtvTooltip'
import { TOTAL_COLLATERAL_DESCRIPTION, TOTAL_COLLATERAL_TITLE } from '@/llamalend/tooltips/TotalCollateralTooltip'
import { TvlTooltipContent } from '@/llamalend/tooltips/TvlTooltip'
import { TooltipDescription, TooltipWrapper } from '@ui/components/TooltipComponents'
import { MarketRateType } from '@evm-ui/types/market'
import { boolFilterFn, listNotEmptyFilterFn, multiFilterFn, rangeFilterFn } from '@ui/features/tables/filters'
import { t } from '@ui/lib/i18n'
import { CollateralYieldCell } from '../cells/CollateralYieldCell'
import { CompactUsdCell } from '../cells/CompactUsdCell'
import { LineGraphCell } from '../cells/LineGraphCell'
import { MaxLeverageCell } from '../cells/MaxLeverageCell'
import { PercentCell } from '../cells/PercentCell'
import { RateCell } from '../cells/RateCell/RateCell'
import { TvlCell } from '../cells/TvlCell'
import { MARKET_TITLES } from './column.titles'
import { MarketColumnId } from './columns.enum'
import { adapt, defineMarketTable, inGroup } from './market-table'
import {
  assetsColumn,
  borrowRateColumn,
  columnHelper,
  liquidityUsdColumn,
  type MarketTable,
  solvencyColumn,
  supplyRateColumn,
  utilizationColumn,
} from './shared.columns'

export const MARKETS_TABLE: MarketTable = defineMarketTable({
  testId: 'lamalend-markets',
  defaultSort: [{ id: MarketColumnId.LiquidityUsd, desc: true }],
  sortQueryField: 'sort',
  storageKey: 'llamalend-markets',
  deprecatedVariants: ['hasPositions', 'noPositions'], // used for the v9 -> v10 migration, this will be removed in the future
  columns: columnHelper.columns([
    assetsColumn,
    ...inGroup(t`Borrow`, [
      borrowRateColumn,
      columnHelper.accessor('rates.borrowTotalApr', {
        id: MarketColumnId.NetBorrowRate,
        header: MARKET_TITLES[MarketColumnId.NetBorrowRate],
        cell: RateCell,
        meta: {
          type: 'numeric',
          unit: 'percentage',
          tooltip: { title: MARKET_TITLES[MarketColumnId.NetBorrowRate], body: <NetBorrowAprTooltipContent /> },
          defaultHidden: true,
        },
        sortUndefined: 'last',
      }),
      columnHelper.accessor(
        ({ collateralYields }) => sumCollateralYields(collateralYields, 'collateral') ?? undefined,
        {
          id: MarketColumnId.CollateralYield,
          header: MARKET_TITLES[MarketColumnId.CollateralYield],
          cell: CollateralYieldCell,
          meta: { type: 'numeric', unit: 'percentage', defaultHidden: true },
          sortUndefined: 'last',
        },
      ),
    ]),
    ...inGroup(t`Lend`, [
      supplyRateColumn,
      columnHelper.accessor(
        ({ rates: { lendTotalApyMinBoosted, scrvUsdApy } }) => lendTotalApyMinBoosted ?? scrvUsdApy,
        {
          id: MarketColumnId.NetSupplyRate,
          header: MARKET_TITLES[MarketColumnId.NetSupplyRate],
          cell: RateCell,
          meta: {
            type: 'numeric',
            tooltip: { title: MARKET_TITLES[MarketColumnId.NetSupplyRate], body: <TotalSupplyApyTooltipContent /> },
            defaultHidden: true,
          },
          sortUndefined: 'last',
        },
      ),
    ]),
    ...inGroup(t`Borrow`, [
      columnHelper.accessor('rates.borrowApr', {
        id: MarketColumnId.BorrowChart,
        header: MARKET_TITLES[MarketColumnId.BorrowChart],
        enableSorting: false,
        cell: c => <LineGraphCell market={c.row.original} type={MarketRateType.Borrow} />,
        meta: { defaultHidden: true },
      }),
    ]),
    ...inGroup(t`Markets`, [
      columnHelper.accessor(row => row.maxCollateralLeverage ?? undefined, {
        id: MarketColumnId.MaxLeverage,
        header: MARKET_TITLES[MarketColumnId.MaxLeverage],
        cell: MaxLeverageCell,
        meta: { type: 'numeric' },
        sortUndefined: 'last',
      }),
      columnHelper.accessor(row => row.maxEquityLeverage ?? undefined, {
        id: MarketColumnId.MaxEquityLeverage,
        header: MARKET_TITLES[MarketColumnId.MaxEquityLeverage],
        cell: MaxLeverageCell,
        meta: { type: 'numeric', tooltip: maxLeverageTooltip() },
        sortUndefined: 'last',
      }),
      columnHelper.accessor(row => row.maxLtv ?? undefined, {
        id: MarketColumnId.MaxLtv,
        header: MARKET_TITLES[MarketColumnId.MaxLtv],
        cell: PercentCell,
        meta: { type: 'numeric', unit: 'percentage', defaultHidden: true, tooltip: maxLtvTooltip() },
        filterFn: rangeFilterFn,
        sortUndefined: 'last',
      }),
      adapt(utilizationColumn, { meta: { defaultHidden: true } }),
      solvencyColumn,
      liquidityUsdColumn,
      columnHelper.accessor('totalDebtUsd', {
        id: MarketColumnId.TotalDebt,
        header: MARKET_TITLES[MarketColumnId.TotalDebt],
        cell: CompactUsdCell,
        meta: { type: 'numeric', defaultHidden: true },
        sortUndefined: 'last',
      }),
      columnHelper.accessor('totalCollateralUsd', {
        id: MarketColumnId.TotalCollateralUsd,
        header: MARKET_TITLES[MarketColumnId.TotalCollateralUsd],
        cell: CompactUsdCell,
        meta: {
          type: 'numeric',
          defaultHidden: true,
          tooltip: {
            title: TOTAL_COLLATERAL_TITLE,
            body: (
              <TooltipWrapper>
                <TooltipDescription text={TOTAL_COLLATERAL_DESCRIPTION} />
              </TooltipWrapper>
            ),
          },
        },
        sortUndefined: 'last',
      }),
      columnHelper.accessor('tvl', {
        id: MarketColumnId.Tvl,
        header: MARKET_TITLES[MarketColumnId.Tvl],
        cell: TvlCell,
        meta: {
          type: 'numeric',
          unit: 'dollar',
          tooltip: { title: MARKET_TITLES[MarketColumnId.Tvl], body: <TvlTooltipContent /> },
        },
        sortUndefined: 'last',
        filterFn: rangeFilterFn,
      }),
    ]),
    columnHelper.accessor('blockchainId', { id: MarketColumnId.Chain, filterFn: multiFilterFn }),
    columnHelper.accessor('assets.collateral.symbol', { id: MarketColumnId.CollateralSymbol, filterFn: multiFilterFn }),
    columnHelper.accessor('assets.borrowed.symbol', { id: MarketColumnId.BorrowedSymbol, filterFn: multiFilterFn }),
    columnHelper.accessor('isFavorite', { id: MarketColumnId.IsFavorite, filterFn: boolFilterFn }),
    columnHelper.accessor('rewards', { id: MarketColumnId.Rewards, filterFn: listNotEmptyFilterFn }),
    columnHelper.accessor('deprecatedMessage', { id: MarketColumnId.DeprecatedMessage, filterFn: boolFilterFn }),
    columnHelper.accessor('type', { id: MarketColumnId.Type, filterFn: multiFilterFn }),
    columnHelper.accessor('version', { id: MarketColumnId.Version, filterFn: multiFilterFn }),
  ]),
})
