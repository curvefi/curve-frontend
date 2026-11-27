import { BigNumber } from 'bignumber.js'
import { useMemo } from 'react'
import { useLoanToValueFromUserState } from '@/llamalend/features/manage-loan/hooks/useLoanToValueFromUserState'
import { useRepayCarryApr } from '@/llamalend/hooks/useCarryApr'
import { useRepayEquityLeverage } from '@/llamalend/hooks/useEquityLeverage'
import { useLegacyHealthQueries } from '@/llamalend/hooks/useLegacyHealthQueries'
import { calculateReturnToWallet } from '@/llamalend/llama.utils'
import { useMarketOraclePrice } from '@/llamalend/queries/market/market-oracle-price.query'
import { useRepayExpectedBorrowed } from '@/llamalend/queries/repay/repay-expected-borrowed.query'
import { useRepayFutureLeverage } from '@/llamalend/queries/repay/repay-future-leverage.query'
import { useRepayEstimateGas } from '@/llamalend/queries/repay/repay-gas-estimate.query'
import { getRepayHealthOptions } from '@/llamalend/queries/repay/repay-health.query'
import { useRepayIsApproved } from '@/llamalend/queries/repay/repay-is-approved.query'
import { useRepayPrices } from '@/llamalend/queries/repay/repay-prices.query'
import { useUserCurrentLeverage } from '@/llamalend/queries/user/user-current-leverage.query'
import { useUserState } from '@/llamalend/queries/user/user-state.query'
import type {
  RepayCalculatedValues,
  RepayFormData,
  RepayFormValues,
  RepayParams,
} from '@/llamalend/queries/validation/repay.types'
import { useBorrowRates } from '@/llamalend/widgets/action-card/hooks/useBorrowRates'
import { usePrevLoanState } from '@/llamalend/widgets/action-card/hooks/usePrevLoanState'
import { LoanActionInfoList } from '@/llamalend/widgets/action-card/LoanActionInfoList'
import type { IChainId } from '@curvefi/llamalend-api/lib/interfaces'
import { useNewLlamalendHealth, useLlamalendEquityLeverage } from '@evm-ui/hooks/useFeatureFlags'
import type { UserMarketParams } from '@evm-ui/queries/query-types'
import type { MarketType } from '@evm-ui/types/market'
import { type Address, type Token } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { maybes } from '@primitives/objects.utils'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import { combineQueryState } from '@ui/features/queries/combine'
import { useQuery } from '@ui/features/queries/query-hooks'
import { constQ, mapQuery, q, type Query, type QueryProp } from '@ui/features/queries/util'
import { decimal, decimalMinus, decimalNegate } from '@ui/lib/decimal'
import { getLeverageInfoFields } from '../../../widgets/action-card/hooks/getLeverageInfoFields'

const remainingDebt = (debt: Decimal, repayAmount: Decimal) => {
  const remaining = new BigNumber(debt).minus(repayAmount)
  return decimal(remaining.isNegative() ? 0 : remaining)!
}

function useRepayRemainingDebt(
  { params, prevDebt }: { params: RepayParams; prevDebt: Query<Decimal | null> },
  { isFull, userBorrowed, stateCollateral }: Pick<RepayFormData, 'userBorrowed' | 'isFull' | 'stateCollateral'>,
  enabled: boolean,
) {
  const expectedBorrowed = useRepayExpectedBorrowed(params, enabled)
  const prev = prevDebt.data
  // Repaying from collateral (zap V2 or legacy deleverage) also repays the debt bought by selling that collateral
  const debt: QueryProp<Decimal | null> = isFull
    ? constQ('0')
    : +(stateCollateral ?? 0)
      ? {
          data: prev && expectedBorrowed.data && remainingDebt(prev, expectedBorrowed.data.totalBorrowed),
          ...combineQueryState(prevDebt, expectedBorrowed),
        }
      : mapQuery(prevDebt, () => prev && remainingDebt(prev, userBorrowed ?? '0'))
  return { debt, debtDelta: maybes([debt.data, prev], decimalMinus) }
}

function useReturnToWallet(
  {
    params,
    collateralSymbol,
    borrowedSymbol,
  }: { params: RepayParams; collateralSymbol: string; borrowedSymbol: string },
  enabled: boolean,
) {
  const userState = useUserState(params, enabled)
  const expectedBorrowed = useRepayExpectedBorrowed(params, enabled)
  const data = useMemo(
    () =>
      calculateReturnToWallet({
        totalBorrowed: expectedBorrowed.data?.totalBorrowed,
        userState: userState.data,
        stateCollateralDelta: params.stateCollateral ?? undefined,
        collateralSymbol,
        borrowedSymbol,
      }),
    [collateralSymbol, params.stateCollateral, borrowedSymbol, userState.data, expectedBorrowed.data],
  )
  return enabled ? { data, ...combineQueryState(expectedBorrowed, userState) } : undefined
}

export function RepayLoanInfoList({
  controllerAddress,
  marketType,
  isControllerApproved,
  tokens: { collateralToken, borrowToken },
  showLeverage,
  form: {
    params,
    params: { isFull },
    isTouched,
    values: { stateCollateral, userBorrowed },
  },
  isInSoftLiquidation,
}: {
  controllerAddress: Address | undefined
  marketType: MarketType
  isControllerApproved: boolean | undefined
  tokens: { collateralToken: Token | undefined; borrowToken: Token | undefined }
  showLeverage: boolean | undefined
  form: ValidatedForm<RepayFormValues, UserMarketParams<IChainId>, RepayCalculatedValues>
  isInSoftLiquidation?: boolean
}) {
  const isNewLlamalendHealth = useNewLlamalendHealth()
  const isOpen = isTouched('stateCollateral', 'userBorrowed')
  const isEquityLeverage = useLlamalendEquityLeverage()
  const prevLoanState = usePrevLoanState({ params, collateralToken, borrowToken }, isOpen)
  const { prevCollateral, prevDebt } = prevLoanState
  const { debt, debtDelta } = useRepayRemainingDebt(
    { params, prevDebt },
    { isFull, userBorrowed, stateCollateral },
    isOpen,
  )

  return (
    <LoanActionInfoList
      isOpen={isOpen}
      carryApr={useRepayCarryApr(params, { debt, debtDelta }, isOpen)}
      isApproved={q(useRepayIsApproved(params, isOpen))}
      gas={q(useRepayEstimateGas({ ...params, isControllerApproved }, isOpen))}
      health={q(
        useLegacyHealthQueries(isHealthFull =>
          getRepayHealthOptions({ ...params, isHealthFull }, isOpen && !isNewLlamalendHealth),
        ),
      )}
      liquidationBuffer={q(useQuery(getRepayHealthOptions({ ...params, isHealthFull: false }, isOpen)))}
      prices={q(useRepayPrices(params, !isInSoftLiquidation))} // when in soft liquidation, the prices do not change
      oraclePrice={q(useMarketOraclePrice(params, isOpen))}
      isFullRepay={isFull}
      debt={q(debt)}
      loanToValue={q(
        useLoanToValueFromUserState(
          {
            chainId: params.chainId,
            marketId: params.marketId,
            userAddress: params.userAddress,
            collateralDelta: stateCollateral && decimalNegate(stateCollateral),
            expectedBorrowed: debt?.data,
          },
          isOpen,
        ),
      )}
      returnToWallet={useReturnToWallet(
        { params, collateralSymbol: collateralToken?.symbol ?? '', borrowedSymbol: borrowToken?.symbol ?? '' },
        isOpen && !!isFull,
      )}
      {...getLeverageInfoFields({
        // we need to use the leverage implementations to do any swap. deleverage implementation cannot show the expected values
        leverageEnabled: showLeverage,
        collateralLeverageValue: useRepayFutureLeverage(params, isOpen && !isEquityLeverage),
        prevCollateralLeverageValue: useUserCurrentLeverage(params, isOpen && !isEquityLeverage),
        isEquityLeverage,
        equityLeverage: useRepayEquityLeverage(params, debt, isOpen),
        prevCollateral,
        leverageTotalCollateral: mapQuery(prevCollateral, prev =>
          isFull ? decimal(0) : decimal(new BigNumber(prev).minus(stateCollateral ?? '0')),
        ),
        // routeImage: useRepayRouteImage(params, isOpen),
      })}
      {...useBorrowRates({ params, marketType, controllerAddress, debtDelta }, isOpen)}
      {...prevLoanState}
    />
  )
}
