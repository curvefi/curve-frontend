import { useWithdrawExpectedVaultShares } from '@/llamalend/queries/supply/supply-expected-vault-shares.query'
import { useWithdrawEstimateGas } from '@/llamalend/queries/supply/supply-withdraw-estimate-gas.query'
import type {
  WithdrawCalculatedValues,
  WithdrawFormValues,
  WithdrawParams,
} from '@/llamalend/queries/validation/supply.validation'
import { useSupplyRates } from '@/llamalend/widgets/action-card/hooks/useSupplyRates'
import { SupplyActionInfoList } from '@/llamalend/widgets/action-card/SupplyActionInfoList'
import type { IChainId } from '@curvefi/llamalend-api/lib/interfaces'
import type { UserMarketParams } from '@evm-ui/queries/query-types'
import { type Address, type Token } from '@primitives/address.utils'
import { maybes } from '@primitives/objects.utils'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import { combineQueries } from '@ui/features/queries/combine'
import { mapQuery, q } from '@ui/features/queries/util'
import { decimalMinus, decimalNegate } from '@ui/lib/decimal'
import { useVaultUserBalances } from '../hooks/useVaultUserBalances'

type WithdrawSupplyInfoListProps<ChainId extends IChainId> = {
  params: WithdrawParams<ChainId>
  tokens: { borrowToken: Token | undefined }
  form: ValidatedForm<WithdrawFormValues, UserMarketParams<ChainId>, WithdrawCalculatedValues>
  controllerAddress: Address | undefined
}

export function WithdrawSupplyInfoList<ChainId extends IChainId>({
  params,
  tokens,
  form,
  controllerAddress,
}: WithdrawSupplyInfoListProps<ChainId>) {
  const { chainId, marketId, userAddress, withdrawAmount, isFull } = params
  const isOpen = form.isTouched('withdrawAmount')

  const { prevRates, rates, prevNetSupplyApy, netSupplyApy } = useSupplyRates(
    { params, reservesDelta: decimalNegate(withdrawAmount), controllerAddress },
    isOpen,
  )

  const userBalances = useVaultUserBalances({ chainId, marketId, userAddress }, isOpen)
  const expectedWithdrawShares = useWithdrawExpectedVaultShares(params, isOpen)

  return (
    <SupplyActionInfoList
      isOpen={isOpen}
      suppliedSymbol={tokens.borrowToken?.symbol}
      prevVaultShares={mapQuery(userBalances, d => d.totalShares)}
      vaultShares={combineQueries(
        [userBalances, expectedWithdrawShares],
        ({ depositedShares, totalShares }, expectedWithdrawShares) =>
          maybes([totalShares, isFull ? depositedShares : expectedWithdrawShares], decimalMinus),
      )}
      prevSuppliedAssets={mapQuery(userBalances, d => d.totalSharesAmount)}
      suppliedAssets={mapQuery(userBalances, d => maybes([d.totalSharesAmount, withdrawAmount], decimalMinus))}
      prevSupplyApy={mapQuery(prevRates, d => d.lendApy)}
      supplyApy={mapQuery(rates, d => d.lendApy)}
      prevNetSupplyApy={prevNetSupplyApy}
      netSupplyApy={netSupplyApy}
      gas={q(useWithdrawEstimateGas(params, isOpen))}
    />
  )
}
