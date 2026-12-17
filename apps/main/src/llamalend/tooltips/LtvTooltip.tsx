import { TooltipDescription, TooltipFormula, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const LTV_TITLE = t`LTV`

export const LtvTooltipContent = () => (
  <TooltipWrapper>
    <TooltipDescription text={t`Debt as a share of collateral value.`} />
    <TooltipFormula
      formula={t`LTV = D ÷ V`}
      terms={[
        { symbol: 'D', label: t`debt` },
        { symbol: 'V', label: t`collateral value` },
      ]}
    />
  </TooltipWrapper>
)

export const ltvTooltip = () => ({ title: LTV_TITLE, body: <LtvTooltipContent /> })
