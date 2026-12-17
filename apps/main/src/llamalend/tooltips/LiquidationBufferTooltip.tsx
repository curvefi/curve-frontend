import { maybe } from '@primitives/objects.utils'
import {
  TooltipDescription,
  TooltipFormula,
  TooltipItem,
  TooltipItems,
  TooltipWrapper,
} from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const LIQUIDATION_BUFFER_TITLE = t`Liquidation buffer`

export const LiquidationBufferDefinition = () => (
  <>
    <TooltipDescription
      text={t`Margin before full liquidation, as a share of the debt. Below 0%, anyone can liquidate the position once the oracle price reaches its range. A full liquidation takes all the collateral to repay the debt, so the borrower loses the remaining equity.`}
    />
    <TooltipFormula
      formula={t`Buffer = (R × (1 − d) − D) ÷ D`}
      terms={[
        { symbol: 'R', label: t`borrow tokens held after converting through the whole liquidation range` },
        { symbol: 'd', label: t`liquidation discount` },
        { symbol: 'D', label: t`debt` },
      ]}
    />
  </>
)

/** Written for any borrower, so the market participants table can reuse it. The amount is the buffer in borrow tokens. */
export const LiquidationBufferTooltipContent = ({ amount }: { amount?: string }) => (
  <TooltipWrapper>
    <LiquidationBufferDefinition />
    {maybe(amount, amount => (
      <TooltipItems secondary>
        <TooltipItem title={t`Buffer amount`} variant="independent">
          {amount}
        </TooltipItem>
      </TooltipItems>
    ))}
  </TooltipWrapper>
)

export const liquidationBufferTooltip = (amount?: string) => ({
  title: LIQUIDATION_BUFFER_TITLE,
  body: <LiquidationBufferTooltipContent amount={amount} />,
})
