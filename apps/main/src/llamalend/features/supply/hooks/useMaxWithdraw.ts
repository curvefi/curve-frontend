import {
  useVaultMaxRedeemShares,
  useVaultMaxWithdrawAmount,
} from '@/llamalend/queries/supply/supply-withdraw-limits.query'
import type { WithdrawParams } from '@/llamalend/queries/validation/supply.validation'
import type { IChainId as LlamaChainId } from '@curvefi/llamalend-api/lib/interfaces'
import type { Decimal } from '@primitives/decimal.utils'
import { maybes } from '@primitives/objects.utils'
import { useCombinedQueries } from '@ui/features/queries/combine'
import { mapQuery, q } from '@ui/features/queries/util'
import { decimalEqual } from '@ui/lib/decimal'
import { useVaultUserBalances } from './useVaultUserBalances'

type VaultUserBalances = NonNullable<ReturnType<typeof useVaultUserBalances>['data']>

const getIsWithdrawFull = ({
  withdrawAmount,
  depositedShares,
  maxRedeemShares,
  maxWithdrawAmount,
}: {
  withdrawAmount: Decimal | undefined
  depositedShares: Decimal | undefined
  maxRedeemShares: Decimal | undefined
  maxWithdrawAmount: Decimal | undefined
}) =>
  maybes(
    [withdrawAmount, maxWithdrawAmount, depositedShares, maxRedeemShares],
    (withdrawAmount, maxWithdrawAmount, depositedShares, maxRedeemShares) =>
      // Only use redeem when the vault says the full deposited share balance is redeemable.
      decimalEqual(maxRedeemShares, depositedShares) &&
      // Flip to full mode once the entered amount reaches the current max withdrawable assets.
      decimalEqual(withdrawAmount, maxWithdrawAmount),
  )

export function useMaxWithdrawTokenValues<ChainId extends LlamaChainId>({
  params,
}: {
  params: WithdrawParams<ChainId>
}) {
  const userBalances = useVaultUserBalances(params)
  const maxWithdrawAmount = useVaultMaxWithdrawAmount(params)
  const maxRedeemShares = useVaultMaxRedeemShares(params)

  const isFull = useCombinedQueries(
    [userBalances, maxWithdrawAmount, maxRedeemShares],
    ({ depositedShares }: VaultUserBalances, maxWithdrawAmount: Decimal, maxRedeemShares: Decimal) =>
      getIsWithdrawFull({
        withdrawAmount: params.withdrawAmount ?? undefined,
        depositedShares,
        maxRedeemShares,
        maxWithdrawAmount,
      }),
  )

  return {
    maxWithdrawAmount: { ...q(maxWithdrawAmount), fieldName: 'maxWithdrawAmount' as const },
    userVaultShares: mapQuery(userBalances, d => d.depositedShares),
    maxStakedShares: mapQuery(userBalances, d => d.stakedShares),
    isFull,
  }
}
