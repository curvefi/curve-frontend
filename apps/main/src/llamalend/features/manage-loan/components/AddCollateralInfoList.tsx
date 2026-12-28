import { BigNumber } from 'bignumber.js'
import { useLoanToValueFromUserState } from '@/llamalend/features/manage-loan/hooks/useLoanToValueFromUserState'
import { useAddCollateralCarryApr } from '@/llamalend/hooks/useCarryApr'
import { useAddCollateralEquityLeverage } from '@/llamalend/hooks/useEquityLeverage'
import { useLegacyHealthQueries } from '@/llamalend/hooks/useLegacyHealthQueries'
import { useAddCollateralFutureLeverage } from '@/llamalend/queries/add-collateral/add-collateral-future-leverage.query'
import { useAddCollateralEstimateGas } from '@/llamalend/queries/add-collateral/add-collateral-gas-estimate.query'
import { getAddCollateralHealthOptions } from '@/llamalend/queries/add-collateral/add-collateral-health.query'
import { useAddCollateralPrices } from '@/llamalend/queries/add-collateral/add-collateral-prices.query'
import { useMarketOraclePrice } from '@/llamalend/queries/market/market-oracle-price.query'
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
import { decimal } from '@ui/lib/decimal'
import { getLeverageInfoFields } from '../../../widgets/action-card/hooks/getLeverageInfoFields'

export function AddCollateralInfoList<ChainId extends IChainId>({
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
    stateCollateral => userCollateral && decimal(new BigNumber(stateCollateral).plus(userCollateral))!,
  )
  return (
    <LoanActionInfoList
      isOpen={isOpen}
      carryApr={useAddCollateralCarryApr(params, isOpen)}
      gas={q(useAddCollateralEstimateGas(params, isOpen))}
      health={q(
        useLegacyHealthQueries(isFull =>
          getAddCollateralHealthOptions({ ...params, isFull }, isOpen && !isNewLlamalendHealth),
        ),
      )}
      liquidationBuffer={q(useQuery(getAddCollateralHealthOptions({ ...params, isFull: false }, isOpen)))}
      debt={prevDebt}
      loanToValue={q(
        useLoanToValueFromUserState(
          {
            chainId: params.chainId,
            marketId: params.marketId,
            userAddress: params.userAddress,
            collateralDelta: userCollateral,
            expectedBorrowed: prevDebt.data,
          },
          isOpen && !!userCollateral,
        ),
      )}
      collateral={collateral}
      prices={q(useAddCollateralPrices(params, isOpen))}
      oraclePrice={q(useMarketOraclePrice(params, isOpen))}
      {...getLeverageInfoFields({
        showLeverageDetails: false,
        collateralLeverage: useAddCollateralFutureLeverage(params, isOpen && !isEquityLeverageFlag),
        prevCollateralLeverage: useUserCurrentLeverage(params, isOpen && !isEquityLeverageFlag),
        isEquityLeverageFlag,
        equityLeverage: useAddCollateralEquityLeverage(params, isOpen),
        prevCollateral,
        leverageTotalCollateral: collateral,
        collateralDelta: userCollateral,
      })}
      {...prevLoanState}
      {...useBorrowRates({ params, marketType, controllerAddress }, isOpen)}
    />
  )
}
