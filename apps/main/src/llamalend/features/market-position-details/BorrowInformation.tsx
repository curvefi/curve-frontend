import { getCollateralValue, getLoanToValue } from '@/llamalend/equity-leverage.utils'
import { useMarketContext } from '@/llamalend/features/market-context'
import {
  formatDistanceToRange,
  formatRangePrices,
  getBandCount,
  getDistanceToRange,
  getPositionHealthThresholds,
} from '@/llamalend/health.utils'
import { useCarryApr } from '@/llamalend/hooks/useCarryApr'
import { useEquityLeverage } from '@/llamalend/hooks/useEquityLeverage'
import { usePositionPnlAndEquity } from '@/llamalend/hooks/usePositionPnlAndEquity'
import { tokenMetric, type MarketTokensOrEmpty } from '@/llamalend/llama.utils'
import { useMarketOraclePrice } from '@/llamalend/queries/market/market-oracle-price.query'
import { useUserBands } from '@/llamalend/queries/user/user-bands.query'
import { usePositionHealth } from '@/llamalend/queries/user/user-health.query'
import { useUserPrices } from '@/llamalend/queries/user/user-prices.query'
import { useUserState } from '@/llamalend/queries/user/user-state.query'
import { carryAprTooltip } from '@/llamalend/tooltips/CarryAprTooltip'
import { collateralValueTooltip, getPositionCollateralTokens } from '@/llamalend/tooltips/CollateralValueTooltip'
import { debtTooltip } from '@/llamalend/tooltips/DebtTooltip'
import { distanceToRangeTooltip } from '@/llamalend/tooltips/DistanceToRangeTooltip'
import { equityTooltip } from '@/llamalend/tooltips/EquityTooltip'
import { leverageTooltip } from '@/llamalend/tooltips/LeverageTooltip'
import { ltvTooltip } from '@/llamalend/tooltips/LtvTooltip'
import { TooltipOptions } from '@/llamalend/tooltips/tooltip.utils'
import { useLlamalendEquityLeverage, useLlamalendPositionPnl } from '@evm-ui/hooks/useFeatureFlags'
import type { UserMarketParams } from '@evm-ui/queries/query-types'
import { useTokenUsdRate } from '@evm-ui/queries/token-usd-rate.query'
import Collapse from '@mui/material/Collapse'
import Stack from '@mui/material/Stack'
import { formatNumber, UNAVAILABLE_NOTATION } from '@primitives/number.utils'
import { maybe, maybes } from '@primitives/objects.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { combineQueries } from '@ui/features/queries/combine'
import { mapQuery, q } from '@ui/features/queries/util'
import { usePositionDetailsOpen } from '@ui/features/storage/useLocalStorage'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { decimalMultiply } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { formatToken, getTokenPairUnit, UNAVAILABLE_TOKEN_SYMBOL } from '@ui/lib/tokens'
import { HealthMetric, LiquidationBufferMetric } from './health/HealthMetrics'
import { BORROW_METRIC_CATEGORY, getLeverageValueColor, getLeverageFallback } from './market-position-details.utils'
import { PnlMetric } from './PnlMetric'

const { Grid } = SizesAndSpaces

type BorrowInformationProps = { params: UserMarketParams; tokens: MarketTokensOrEmpty }

export const BorrowInformation = ({ params, tokens: { collateralToken, borrowToken } }: BorrowInformationProps) => {
  const { chainId, controllerAddress } = useMarketContext()
  const [isDetailsOpen] = usePositionDetailsOpen()
  const thresholds = getPositionHealthThresholds(chainId, controllerAddress)
  const position = usePositionHealth(params, thresholds)
  const userState = useUserState(params)
  const equityLeverage = useEquityLeverage({ params })
  const carryApr = useCarryApr({ params })
  const isPositionPnl = useLlamalendPositionPnl()
  const positionPnl = usePositionPnlAndEquity(params, isPositionPnl)
  const oraclePrice = useMarketOraclePrice(params)
  const userPrices = useUserPrices(params)
  const userBands = useUserBands(params)
  const borrowUsdRate = useTokenUsdRate({ chainId: params.chainId, tokenAddress: borrowToken?.address })

  const collateralValue = combineQueries([oraclePrice, userState], (oraclePrice, userState) =>
    getCollateralValue(userState, oraclePrice),
  )
  const loanToValue = combineQueries([userState, oraclePrice], (userState, oraclePrice) =>
    getLoanToValue(userState.debt, getCollateralValue(userState, oraclePrice)),
  )
  const distanceToRange = combineQueries([oraclePrice, userPrices], (oraclePrice, prices) =>
    maybe(prices, prices => getDistanceToRange(oraclePrice, prices)),
  )
  const borrowSymbol = borrowToken?.symbol ?? UNAVAILABLE_TOKEN_SYMBOL
  const priceUnit = getTokenPairUnit([collateralToken?.symbol, borrowToken?.symbol])

  return (
    <Stack>
      <MetricsGrid variant="mobileRows">
        <HealthMetric position={position} thresholds={thresholds} />
        <Metric
          category={BORROW_METRIC_CATEGORY}
          label={t`Distance to range`}
          value={distanceToRange}
          valueOptions={{ abbreviate: false, fallback: UNAVAILABLE_NOTATION, formatter: formatDistanceToRange }}
          valueTooltip={{
            ...distanceToRangeTooltip({ userPrices: q(userPrices), params, priceUnit }),
            ...TooltipOptions,
          }}
          {...(isDetailsOpen && { notional: mapQuery(userPrices, prices => maybe(prices, formatRangePrices)) })}
        />
        {isPositionPnl && (
          <Metric
            category={BORROW_METRIC_CATEGORY}
            label={t`Equity`}
            valueTooltip={{ ...equityTooltip(), ...TooltipOptions }}
            {...tokenMetric({
              value: positionPnl.equity,
              symbol: borrowToken?.symbol,
              ...(isDetailsOpen && { usdRate: q(borrowUsdRate) }),
            })}
          />
        )}
        {useLlamalendEquityLeverage() && (
          <Metric
            category={BORROW_METRIC_CATEGORY}
            label={t`Leverage`}
            value={equityLeverage.current}
            valueOptions={{
              unit: 'multiplier',
              fallback: getLeverageFallback(equityLeverage.isZapLeveraged.data),
              color: getLeverageValueColor(equityLeverage.current.data),
            }}
            valueTooltip={{ ...leverageTooltip(equityLeverage), ...TooltipOptions }}
          />
        )}
        <LiquidationBufferMetric
          position={position}
          thresholds={thresholds}
          borrowSymbol={borrowToken?.symbol}
          showNotional={isDetailsOpen}
        />
        {isPositionPnl && (
          <PnlMetric
            pnl={positionPnl.pnl}
            borrowSymbol={borrowToken?.symbol}
            collateralSymbol={collateralToken?.symbol}
            borrowUsdRate={q(borrowUsdRate)}
            showNotional={isDetailsOpen}
          />
        )}
        <Metric
          category={BORROW_METRIC_CATEGORY}
          label={t`Carry APR`}
          value={carryApr?.current}
          valueOptions={{ unit: 'percentage', fallback: UNAVAILABLE_NOTATION }}
          valueTooltip={{
            ...carryAprTooltip({ hasYieldMultiple: isDetailsOpen && carryApr?.yieldMultiplier.data != null }),
            ...TooltipOptions,
          }}
          {...(isDetailsOpen &&
            carryApr &&
            // markets without collateral yield have no multiplier and shouldn't render the notional line
            carryApr.yieldMultiplier.data !== null && {
              notional: mapQuery(carryApr.yieldMultiplier, multiplier =>
                maybe(multiplier, value => `${formatNumber(value, 'multiplier')} ${t`yield`}`),
              ),
            })}
        />
      </MetricsGrid>
      <Collapse in={isDetailsOpen}>
        <MetricsGrid variant="mobileRows" sx={{ paddingBlockStart: Grid.Row_Spacing }}>
          <Metric
            category={BORROW_METRIC_CATEGORY}
            label={t`Collateral value`}
            {...tokenMetric({ value: collateralValue, symbol: borrowSymbol, usdRate: q(borrowUsdRate) })}
            valueTooltip={{
              ...collateralValueTooltip({
                tokens: getPositionCollateralTokens({
                  collateral: userState.data?.collateral,
                  oraclePrice: oraclePrice.data,
                  collateralSymbol: collateralToken?.symbol,
                  converted: userState.data?.convertedBorrowed,
                  borrowSymbol: borrowToken?.symbol,
                  value: collateralValue.data,
                }),
                total: (
                  <>
                    {formatToken(collateralValue.data, borrowSymbol, 'amount')}
                    {formatNumber(
                      maybes([collateralValue.data, borrowUsdRate.data], (value, rate) => decimalMultiply(value, rate)),
                      'usd.amount',
                    )}
                  </>
                ),
              }),
              ...TooltipOptions,
            }}
          />
          <Metric
            category={BORROW_METRIC_CATEGORY}
            label={t`Total debt`}
            {...tokenMetric({
              value: mapQuery(userState, ({ debt }) => debt),
              symbol: borrowToken?.symbol,
              usdRate: q(borrowUsdRate),
            })}
            valueTooltip={{ ...debtTooltip(), ...TooltipOptions }}
          />
          <Metric
            category={BORROW_METRIC_CATEGORY}
            label={t`LTV ratio`}
            value={loanToValue}
            valueOptions={{
              abbreviate: false,
              fallback: UNAVAILABLE_NOTATION,
              formatter: value => formatNumber(value, 'percent.rate'),
            }}
            valueTooltip={{ ...ltvTooltip(), ...TooltipOptions }}
          />
          <Metric
            category={BORROW_METRIC_CATEGORY}
            label={t`Bands`}
            value={mapQuery(userBands, getBandCount)}
            valueOptions={{ abbreviate: false, fallback: UNAVAILABLE_NOTATION }}
          />
        </MetricsGrid>
      </Collapse>
    </Stack>
  )
}
