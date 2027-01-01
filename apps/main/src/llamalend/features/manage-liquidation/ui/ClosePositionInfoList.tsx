import type { MarketTokensOrEmpty } from '@/llamalend/llama.utils'
import { useCloseEstimateGas } from '@/llamalend/queries/close-loan/close-loan-gas-estimate.query'
import { useCloseLoanIsApproved } from '@/llamalend/queries/close-loan/close-loan-is-approved.query'
import { useMarketOraclePrice } from '@/llamalend/queries/market/market-oracle-price.query'
import type { CloseLoanParams } from '@/llamalend/queries/validation/manage-loan.types'
import { usePrevLoanState } from '@/llamalend/widgets/action-card/hooks/usePrevLoanState'
import { LoanActionInfoList } from '@/llamalend/widgets/action-card/LoanActionInfoList'
import { constQ, q } from '@ui/features/queries/util'

type ClosePositionInfoListProps = { tokens: MarketTokensOrEmpty; params: CloseLoanParams }

export const ClosePositionInfoList = ({
  params,
  tokens: { borrowToken, collateralToken },
}: ClosePositionInfoListProps) => (
  <LoanActionInfoList
    isOpen
    isFullRepay
    gas={q(useCloseEstimateGas(params))}
    debt={constQ('0')}
    collateral={constQ('0')}
    isApproved={q(useCloseLoanIsApproved(params))}
    oraclePrice={q(useMarketOraclePrice(params))}
    {...usePrevLoanState({ params, collateralToken, borrowToken })}
  />
)
