import type { BandRangeOrEmpty } from '@/llamalend/llama.utils'
import { TooltipDescription, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const LIQUIDATION_RANGE_TITLE = t`Liquidation range`

/** The band count limits of the market, or the usual 4 to 50 while the market loads */
export const LiquidationRangeTooltipContent = ({
  bands: { minBands = 4, maxBands = 50 },
}: {
  bands: BandRangeOrEmpty
}) => (
  <TooltipWrapper>
    <TooltipDescription
      text={t`The price range where soft liquidation converts your collateral: into the borrow token as the oracle price falls through it, and back as it rises.`}
    />
    <TooltipDescription
      text={t`The range is split into bands, ${minBands} to ${maxBands}. Each band converts as the price crosses it. More bands give a wider range, a lower max LTV and a lower rebalancing cost. Fewer bands allow a higher LTV.`}
    />
    <TooltipDescription
      text={t`The bottom of the range is not where full liquidation happens. Full liquidation depends on your liquidation buffer.`}
    />
  </TooltipWrapper>
)

export const liquidationRangeTooltip = (bands: BandRangeOrEmpty) => ({
  title: LIQUIDATION_RANGE_TITLE,
  body: <LiquidationRangeTooltipContent bands={bands} />,
})
