import { tokenMetric } from '@/llamalend/llama.utils'
import { availableLiquidityTooltip } from '@/llamalend/tooltips/market.tooltip'
import { totalCollateralTooltip } from '@/llamalend/tooltips/position.tooltip'
import type { TotalCollateralRowsProps } from '@/llamalend/tooltips/PositionTooltipContents'
import { TooltipOptions } from '@/llamalend/tooltips/tooltip.utils'
import type { MarketType } from '@evm-ui/types/market'
import { Metric, type MetricProps } from '@ui/components/Metric'
import { t } from '@ui/lib/i18n'

type MarketMetricProps = Pick<Parameters<typeof tokenMetric>[0], 'usdRate' | 'symbol' | 'value'> &
  Pick<MetricProps, 'category' | 'testId'>

export const TotalDebtMetric = ({ category, testId, ...tokenMetricProps }: MarketMetricProps) => (
  <Metric category={category} testId={testId} label={t`Total debt`} {...tokenMetric(tokenMetricProps)} />
)

export const TotalLiquidityMetric = ({ category, testId, ...tokenMetricProps }: MarketMetricProps) => (
  <Metric
    category={category}
    testId={testId}
    label={t`Total supplied`}
    {...tokenMetric(tokenMetricProps)}
    valueTooltip={{
      title: t`Total supplied`,
      body: t`Total amount lenders have deposited in this market, including the part currently borrowed.`,
      ...TooltipOptions,
    }}
  />
)

export const AvailableLiquidityMetric = ({
  category,
  testId,
  marketType,
  ...tokenMetricProps
}: MarketMetricProps & { marketType: MarketType }) => (
  <Metric
    category={category}
    testId={testId}
    label={t`Available liquidity`}
    {...tokenMetric(tokenMetricProps)}
    valueTooltip={{ ...availableLiquidityTooltip(marketType), ...TooltipOptions }}
  />
)

export const TotalCollateralMetric = ({
  category,
  testId,
  tooltip,
  ...tokenMetricProps
}: MarketMetricProps & { tooltip: TotalCollateralRowsProps }) => (
  <Metric
    category={category}
    testId={testId}
    label={t`Total collateral`}
    {...tokenMetric(tokenMetricProps)}
    valueTooltip={{ ...totalCollateralTooltip(tooltip), ...TooltipOptions }}
  />
)
