import { TooltipDescription, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const CollateralBorrowTooltipContent = () => (
  <TooltipWrapper>
    <TooltipDescription
      text={t`Collateral token, then borrow token. Mint markets take no deposits: to earn from their interest, deposit crvUSD in scrvUSD.`}
    />
  </TooltipWrapper>
)
