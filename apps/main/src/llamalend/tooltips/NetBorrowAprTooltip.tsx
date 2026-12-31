import { NET_BORROW_RATE_TITLE } from '@/llamalend/constants'
import { TooltipDescription, TooltipFooter, TooltipFormula, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

const BORROW_APR_TERM = { symbol: 'B', label: t`Borrow APR` }
const YIELD_TERM = {
  symbol: 'y',
  label: t`collateral yield APR, plus pool fees and CRV if the collateral is a Curve LP token`,
}

export const NetBorrowAprDescription = () => (
  <TooltipDescription
    text={t`Borrow APR minus collateral yield and incentives, as if your collateral were worth as much as your debt. Below 0%, they pay more than the interest. Carry APR uses your actual collateral and debt.`}
  />
)

export const NetBorrowAprFormula = () => (
  <TooltipFormula
    formula={t`Net borrow APR = B − y − I`}
    terms={[BORROW_APR_TERM, YIELD_TERM, { symbol: 'I', label: t`borrow incentives APR, points excluded` }]}
  />
)

export const netBorrowAprTooltip = () => ({
  title: NET_BORROW_RATE_TITLE,
  body: (
    <TooltipWrapper>
      <NetBorrowAprDescription />
      <NetBorrowAprFormula />
    </TooltipWrapper>
  ),
})

/** The action forms leave the borrow incentives out of their net borrow APR, see useBorrowRates */
export const netBorrowAprFormTooltip = () => ({
  title: t`Net borrow APR`,
  body: (
    <TooltipWrapper>
      <TooltipDescription
        text={t`Borrow APR minus collateral yield, as if your collateral were worth as much as your debt. Below 0%, the yield pays more than the interest. Carry APR uses your actual collateral and debt.`}
      />
      <TooltipFormula formula={t`Net borrow APR = B − y`} terms={[BORROW_APR_TERM, YIELD_TERM]} />
      <TooltipFooter>{t`Excludes borrow incentives.`}</TooltipFooter>
    </TooltipWrapper>
  ),
})
