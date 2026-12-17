import { TooltipDescription, TooltipFooter, TooltipFormula, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const NET_BORROW_APR_TITLE = t`Net borrow APR`

export const NetBorrowAprTooltipContent = () => (
  <TooltipWrapper>
    <TooltipDescription
      text={t`Borrow APR minus what your collateral and incentives pay you. Below 0%, you get paid to borrow. Carry APR shows what that earns on your equity once leverage is counted.`}
    />
    <TooltipFormula
      formula={t`Net borrow APR = B − y − I`}
      terms={[
        { symbol: 'B', label: t`Borrow APR` },
        { symbol: 'y', label: t`collateral yield APR` },
        { symbol: 'I', label: t`borrow incentives APR` },
      ]}
    />
    <TooltipFooter>{t`A true cost only when y is paid in the borrow token.`}</TooltipFooter>
  </TooltipWrapper>
)

export const netBorrowAprTooltip = () => ({ title: NET_BORROW_APR_TITLE, body: <NetBorrowAprTooltipContent /> })
