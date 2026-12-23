import { useLoanToValueFromUserState } from '@/llamalend/features/manage-loan/hooks/useLoanToValueFromUserState'
import { useBorrowMoreCarryApr } from '@/llamalend/hooks/useCarryApr'
import { useBorrowMoreEquityLeverage } from '@/llamalend/hooks/useEquityLeverage'
import { useBorrowMoreExpectedCollateral } from '@/llamalend/queries/borrow-more/borrow-more-expected-collateral.query'
import { useBorrowMoreFutureLeverage } from '@/llamalend/queries/borrow-more/borrow-more-future-leverage.query'
import { useBorrowMoreEstimateGas } from '@/llamalend/queries/borrow-more/borrow-more-gas-estimate.query'
import { useBorrowMoreHealth } from '@/llamalend/queries/borrow-more/borrow-more-health.query'
import { useBorrowMoreIsApproved } from '@/llamalend/queries/borrow-more/borrow-more-is-approved.query'
import { useBorrowMorePrices } from '@/llamalend/queries/borrow-more/borrow-more-prices.query'
import { useMarketOraclePrice } from '@/llamalend/queries/market/market-oracle-price.query'
import { useUserCurrentLeverage } from '@/llamalend/queries/user/user-current-leverage.query'
import type {
  BorrowMoreCalculatedValues,
  BorrowMoreFormValues,
} from '@/llamalend/queries/validation/borrow-more.validation'
import { useBorrowRates } from '@/llamalend/widgets/action-card/hooks/useBorrowRates'
import { usePrevLoanState } from '@/llamalend/widgets/action-card/hooks/usePrevLoanState'
import { LoanActionInfoList } from '@/llamalend/widgets/action-card/LoanActionInfoList'
import type { IChainId } from '@curvefi/llamalend-api/lib/interfaces'
import { useLlamalendEquityLeverage, useNewLlamalendHealth } from '@evm-ui/hooks/useFeatureFlags'
import type { UserMarketParams } from '@evm-ui/queries/query-types'
import type { MarketType } from '@evm-ui/types/market'
import { type Address, type Token } from '@primitives/address.utils'
import { maybes } from '@primitives/objects.utils'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import { combineQueries } from '@ui/features/queries/combine'
import { constQ, mapQuery, q, type QueryProp } from '@ui/features/queries/util'
import { decimalSum, ZERO } from '@ui/lib/decimal'
import { getLeverageInfoFields } from '../../../widgets/action-card/hooks/getLeverageInfoFields'

export function BorrowMoreLoanInfoList<ChainId extends IChainId>({
  isControllerApproved,
  tokens: { collateralToken, borrowToken },
  form: {
    params,
    values: { userCollateral, debt, leverageEnabled },
    isTouched,
  },
  controllerAddress,
  marketType,
}: {
  isControllerApproved: QueryProp<boolean>
  tokens: { collateralToken: Token | undefined; borrowToken: Token | undefined }
  controllerAddress: Address | undefined
  marketType: MarketType
  form: ValidatedForm<BorrowMoreFormValues, UserMarketParams<ChainId>, BorrowMoreCalculatedValues>
}) {
  const isNewLlamalendHealth = useNewLlamalendHealth()
  const isOpen = isTouched('userCollateral', 'userBorrowed', 'debt')
  const isEquityLeverageFlag = useLlamalendEquityLeverage()
  const prevLoanState = usePrevLoanState({ params, collateralToken, borrowToken }, isOpen)
  const { prevCollateral, prevDebt } = prevLoanState

  const expectedCollateral = useBorrowMoreExpectedCollateral(params, isOpen && leverageEnabled)
  const totalCollateral = expectedCollateral.data?.totalCollateral
  const collateralDelta = leverageEnabled ? totalCollateral : userCollateral
  return (
    <LoanActionInfoList
      isOpen={isOpen}
      carryApr={useBorrowMoreCarryApr(params, isOpen)}
      isApproved={q(useBorrowMoreIsApproved(params, isOpen))}
      gas={q(useBorrowMoreEstimateGas({ ...params, isControllerApproved }, isOpen))}
      health={q(useBorrowMoreHealth({ ...params, isFull: true }, !isNewLlamalendHealth && isOpen))}
      liquidationBuffer={q(useBorrowMoreHealth({ ...params, isFull: false }, isNewLlamalendHealth && isOpen))}
      prices={q(useBorrowMorePrices(params, isOpen))}
      oraclePrice={q(useMarketOraclePrice(params, isOpen))}
      loanToValue={q(
        useLoanToValueFromUserState(
          {
            chainId: params.chainId,
            marketId: params.marketId,
            userAddress: params.userAddress,
            collateralDelta,
            expectedBorrowed: prevDebt.data && decimalSum(prevDebt.data, debt),
          },
          isOpen,
        ),
      )}
      debt={mapQuery(prevDebt, stateDebt => decimalSum(stateDebt, debt))}
      {...getLeverageInfoFields({
        showLeverageDetails: leverageEnabled,
        collateralLeverage: useBorrowMoreFutureLeverage(params, isOpen && !isEquityLeverageFlag),
        prevCollateralLeverage: useUserCurrentLeverage(params, isOpen && !isEquityLeverageFlag),
        isEquityLeverageFlag,
        equityLeverage: useBorrowMoreEquityLeverage(params),
        prevCollateral,
        leverageTotalCollateral: combineQueries(
          [prevCollateral, leverageEnabled ? expectedCollateral : constQ(null)],
          (prevCollateral, expectedCollateral) =>
            maybes(
              [prevCollateral, (expectedCollateral ? expectedCollateral.totalCollateral : userCollateral) ?? ZERO],
              decimalSum,
            ),
        ),
        collateralDelta,
      })}
      {...useBorrowRates({ params, marketType, controllerAddress, debtDelta: debt }, isOpen)}
      {...prevLoanState}
    />
  )
}
