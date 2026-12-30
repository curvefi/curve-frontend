import type { LlamaMarket } from '@/llamalend/queries/market-list/llama-markets'
import { MarketType } from '@evm-ui/types/market'
import { formatNumber } from '@primitives/number.utils'
import { TooltipDescription, TooltipItem, TooltipItems, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'
import { MarketTypeFormulas } from './AvailableLiquidityTooltip'

export const TVL_TITLE = t`TVL`

const TVL_FORMULA: Record<MarketType, string> = {
  [MarketType.Lend]: t`Lend markets: total collateral + available liquidity`,
  [MarketType.Mint]: t`Mint markets: total collateral`,
}

const format = (value: number) => formatNumber(value, 'usd.notional')

const TvlDescription = () => <TooltipDescription text={t`USD value of what the market holds.`} />

export const TvlTooltipContent = () => (
  <TooltipWrapper>
    <TvlDescription />
    <MarketTypeFormulas formulas={TVL_FORMULA} />
  </TooltipWrapper>
)

export const tvlTooltip = () => ({ title: TVL_TITLE, body: <TvlTooltipContent /> })

/** A table cell explains itself with its own values: the formula stays in the column header. Mint markets hold no liquidity. */
export const tvlCellTooltip = ({ totalCollateralUsd, liquidityUsd, tvl, type }: LlamaMarket) => ({
  title: TVL_TITLE,
  body: (
    <TooltipWrapper>
      <TvlDescription />
      <TooltipItems secondary>
        <TooltipItem title={t`Total collateral`}>{format(totalCollateralUsd)}</TooltipItem>
        {type === MarketType.Lend && <TooltipItem title={t`Available liquidity`}>{format(liquidityUsd)}</TooltipItem>}
      </TooltipItems>
      <TooltipItems>
        <TooltipItem variant="primary" title={TVL_TITLE}>
          {format(tvl)}
        </TooltipItem>
      </TooltipItems>
    </TooltipWrapper>
  ),
})
