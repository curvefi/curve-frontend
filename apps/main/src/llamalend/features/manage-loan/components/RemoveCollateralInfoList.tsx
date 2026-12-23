import { useLoanToValueFromUserState } from '@/llamalend/features/manage-loan/hooks/useLoanToValueFromUserState'
import { useRemoveCollateralCarryApr } from '@/llamalend/hooks/useCarryApr'
import { useRemoveCollateralEquityLeverage } from '@/llamalend/hooks/useEquityLeverage'
import { useLegacyHealthQueries } from '@/llamalend/hooks/useLegacyHealthQueries'
import { useMarketOraclePrice } from '@/llamalend/queries/market/market-oracle-price.query'
import { useRemoveCollateralFutureLeverage } from '@/llamalend/queries/remove-collateral/remove-collateral-future-leverage.query'
import { useRemoveCollateralEstimateGas } from '@/llamalend/queries/remove-collateral/remove-collateral-gas-estimate.query'
import { getRemoveCollateralHealthOptions } from '@/llamalend/queries/remove-collateral/remove-collateral-health.query'
import { useRemoveCollateralPrices } from '@/llamalend/queries/remove-collateral/remove-collateral-prices.query'
import { useUserCurrentLeverage } from '@/llamalend/queries/user/user-current-leverage.query'
import type {
  CollateralCalculatedValues,
  CollateralFormValues,
  CollateralParams,
} from '@/llamalend/queries/validation/manage-loan.types'
import { useBorrowRates } from '@/llamalend/widgets/action-card/hooks/useBorrowRates'
import { usePrevLoanState } from '@/llamalend/widgets/action-card/hooks/usePrevLoanState'
import { LoanActionInfoList } from '@/llamalend/widgets/action-card/LoanActionInfoList'
import type { IChainId } from '@curvefi/llamalend-api/lib/interfaces'
import { useNewLlamalendHealth, useLlamalendEquityLeverage } from '@evm-ui/hooks/useFeatureFlags'
import type { UserMarketParams } from '@evm-ui/queries/query-types'
import type { MarketType } from '@evm-ui/types/market'
import { type Address, type Token } from '@primitives/address.utils'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import { useQuery } from '@ui/features/queries/query-hooks'
import { mapQuery, q } from '@ui/features/queries/util'
import { decimalMax, decimalMinus, decimalNegate } from '@ui/lib/decimal'
import { getLeverageInfoFields } from '../../../widgets/action-card/hooks/getLeverageInfoFields'

export function RemoveCollateralInfoList<ChainId extends IChainId>({
  params,
  values: { userCollateral },
  collateralToken,
  borrowToken,
  form,
  controllerAddress,
  marketType,
}: {
  params: CollateralParams<ChainId>
  values: CollateralFormValues
  collateralToken: Token | undefined
  borrowToken: Token | undefined
  form: ValidatedForm<CollateralFormValues, UserMarketParams<ChainId>, CollateralCalculatedValues>
  controllerAddress: Address | undefined
  marketType: MarketType
}) {
  const isNewLlamalendHealth = useNewLlamalendHealth()
  const isOpen = form.isTouched('userCollateral')
  const isEquityLeverageFlag = useLlamalendEquityLeverage()
  const prevLoanState = usePrevLoanState({ params, collateralToken, borrowToken }, isOpen)
  const { prevCollateral, prevDebt } = prevLoanState
  const collateral = mapQuery(
    prevCollateral,
    stateCollateral => decimalMax('0', decimalMinus(stateCollateral, userCollateral ?? '0')), // validation fails, "max" just to prevent collateral<0 the UI
  )
  return (
    <LoanActionInfoList
      isOpen={isOpen}
      carryApr={useRemoveCollateralCarryApr(params, isOpen)}
      gas={q(useRemoveCollateralEstimateGas(params, isOpen))}
      health={q(
        useLegacyHealthQueries(isFull =>
          getRemoveCollateralHealthOptions({ ...params, isFull }, isOpen && !isNewLlamalendHealth),
        ),
      )}
      liquidationBuffer={q(useQuery(getRemoveCollateralHealthOptions({ ...params, isFull: false }, isOpen)))}
      debt={prevDebt}
      loanToValue={q(
        useLoanToValueFromUserState(
          {
            chainId: params.chainId,
            marketId: params.marketId,
            userAddress: params.userAddress,
            collateralDelta: userCollateral && decimalNegate(userCollateral),
            expectedBorrowed: prevDebt.data,
          },
          isOpen && !!userCollateral,
        ),
      )}
      collateral={collateral}
      prices={q(useRemoveCollateralPrices(params, isOpen))}
      oraclePrice={q(useMarketOraclePrice(params, isOpen))}
      {...getLeverageInfoFields({
        showLeverageDetails: false,
        collateralLeverage: useRemoveCollateralFutureLeverage(params, isOpen && !isEquityLeverageFlag),
        prevCollateralLeverage: useUserCurrentLeverage(params, isOpen && !isEquityLeverageFlag),
        isEquityLeverageFlag,
        equityLeverage: useRemoveCollateralEquityLeverage(params, isOpen),
        prevCollateral,
        leverageTotalCollateral: collateral,
        collateralDelta: userCollateral && decimalNegate(userCollateral),
      })}
      {...prevLoanState}
      {...useBorrowRates({ params, marketType, controllerAddress }, isOpen)}
    />
  )
}
