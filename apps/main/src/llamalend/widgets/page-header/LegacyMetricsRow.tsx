import { MarketTypeSuffix, NET_SUPPLY_RATE_TITLE } from '@/llamalend/constants'
import { RateRewardsIcons } from '@/llamalend/features/market-list/cells/RateCell/RewardsIcons'
import { hasScrvUsd, tokenMetric } from '@/llamalend/llama.utils'
import { BorrowAprMetric } from '@/llamalend/widgets/BorrowAprMetric'
import { ScrvUsdYieldMetric } from '@/llamalend/widgets/ScrvUsdYieldMetric'
import { MarketType } from '@evm-ui/types/market'
import { AVERAGE_CATEGORIES } from '@evm-ui/utils'
import Stack from '@mui/material/Stack'
import { maybe } from '@primitives/objects.utils'
import { Metric } from '@ui/components/Metric'
import { mapQuery, type QueryProp } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import { AvailableLiquidityTooltip } from '../tooltips/AvailableLiquidityTooltip'
import { MarketSupplyRateTooltipContent } from '../tooltips/MarketSupplyRateTooltipContent'
import { HeaderTooltipOptions } from '../tooltips/tooltip.utils'
import type { AvailableLiquidity, BorrowRate, SupplyRate } from './hooks/usePageHeader'

const { Spacing } = SizesAndSpaces

const METRIC_CATEGORY = 'llamalend.marketHeader'

export const LegacyMetricsRow = ({
  borrowRate,
  supplyRate,
  availableLiquidity,
  marketType,
  collateral,
  borrowToken,
}: {
  borrowRate: QueryProp<BorrowRate>
  supplyRate?: QueryProp<SupplyRate>
  availableLiquidity: AvailableLiquidity
  marketType: MarketType
  collateral: { symbol: string } | undefined
  borrowToken: { symbol: string } | undefined
}) => {
  const supplyRatePeriod = supplyRate?.data ? AVERAGE_CATEGORIES[supplyRate.data.averageCategory].period : null

  return (
    <Stack
      direction="row"
      sx={{
        display: { mobile: 'grid', desktop: 'flex' },
        gridTemplateColumns: { mobile: 'repeat(2, minmax(0, 1fr))', desktop: 'none' },
        columnGap: Spacing.xxl,
        rowGap: Spacing.md,
        alignItems: 'center',
        flexWrap: 'wrap',
        justifyContent: 'start',
      }}
    >
      <BorrowAprMetric borrowRate={borrowRate} collateralSymbol={collateral?.symbol} />
      {hasScrvUsd(marketType) && <ScrvUsdYieldMetric category={METRIC_CATEGORY} />}
      {supplyRate && (
        <Metric
          category={METRIC_CATEGORY}
          testId="market-supply-apy"
          label={NET_SUPPLY_RATE_TITLE}
          value={mapQuery(supplyRate, supplyRate => supplyRate.totalMinBoost)}
          valueOptions={{ unit: 'percentage' }}
          notional={mapQuery(supplyRate, ({ totalAverageMinBoost: data }) =>
            maybe(data, value => ({
              value,
              unit: { symbol: `% ${supplyRatePeriod} Avg`, position: 'suffix' as const },
            })),
          )}
          icon={
            <RateRewardsIcons
              extraIncentives={supplyRate.data?.extraIncentives}
              rewards={supplyRate.data?.extraRewards}
            />
          }
          valueTooltip={{
            title: NET_SUPPLY_RATE_TITLE,
            body: (
              // todo: implement loading/error states for tooltip
              <MarketSupplyRateTooltipContent
                supplyApy={supplyRate.data?.supplyApy}
                averageSupplyApy={supplyRate.data?.averageLendApy}
                totalApy={supplyRate.data?.totalMinBoost}
                totalAverageApy={supplyRate.data?.totalAverageMinBoost}
                boost={{
                  type: 'market',
                  apy: supplyRate.data?.supplyApyCrvMaxBoost,
                  totalApy: supplyRate.data?.totalMaxBoost,
                  totalAverageApy: supplyRate.data?.totalAverageMaxBoost,
                }}
                rebasingYieldApy={supplyRate.data?.rebasingYield}
                isLoading={supplyRate.isLoading}
                periodLabel={supplyRatePeriod!}
                extraRewards={supplyRate.data?.extraRewards ?? []}
                extraIncentives={supplyRate.data?.extraIncentives ?? []}
              />
            ),
            ...HeaderTooltipOptions,
          }}
        />
      )}
      {marketType === MarketType.Lend && (
        <Metric
          category={METRIC_CATEGORY}
          testId="market-total-liquidity"
          label={t`Total liquidity`}
          {...tokenMetric({
            value: availableLiquidity.total,
            symbol: borrowToken?.symbol,
            usdRate: availableLiquidity.usdRate,
          })}
          valueTooltip={{
            title: t`Total liquidity`,
            body: t`Total liquidity is the total amount of the borrow token supplied to this lending market, including both available and borrowed liquidity.`,
            ...HeaderTooltipOptions,
          }}
        />
      )}
      <Metric
        category={METRIC_CATEGORY}
        testId="market-available-liquidity"
        label={t`Available liquidity`}
        {...tokenMetric({
          value: availableLiquidity.value,
          symbol: borrowToken?.symbol,
          usdRate: availableLiquidity.usdRate,
        })}
        valueTooltip={{
          title: t`Available Liquidity ${MarketTypeSuffix[marketType]}`,
          body: <AvailableLiquidityTooltip marketType={marketType} />,
          ...HeaderTooltipOptions,
        }}
      />
    </Stack>
  )
}
