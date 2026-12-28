import { useCallback } from 'react'
import { useMarketMutation } from '@/llamalend/mutations/useMarketMutation'
import {
  type WithdrawForm,
  WithdrawMutation,
  withdrawValidationSuite,
  requireVault,
} from '@/llamalend/queries/validation/supply.validation'
import type { IChainId as LlamaChainId, INetworkName as LlamaNetworkId } from '@curvefi/llamalend-api/lib/interfaces'
import { type Address, type Hex } from '@primitives/address.utils'
import { t } from '@ui/lib/i18n'
import { formatTokenAmounts, getTokens } from '../llama.utils'

type WithdrawOptions = {
  marketId: string | undefined
  network: { blockchainId: LlamaNetworkId; chainId: LlamaChainId }
  onReset: () => void
  userAddress: Address | undefined
}

export const useWithdrawMutation = ({
  network,
  network: { chainId },
  marketId,
  userAddress,
  ...props
}: WithdrawOptions) => {
  const { mutate, error, isPending } = useMarketMutation<WithdrawMutation>({
    network,
    isLoanAction: false,
    context: { chainId, marketId, userAddress },
    mutationKey: [{ chainId, marketId, userAddress, name: 'withdraw' }] as const,
    mutationFn: async ({ userVaultShares, withdrawAmount, isFull }, { market }) => {
      const lendMarket = requireVault(market)
      return {
        hash: isFull
          ? ((await lendMarket.vault.redeem(userVaultShares)) as Hex)
          : ((await lendMarket.vault.withdraw(withdrawAmount)) as Hex),
      }
    },
    validationSuite: withdrawValidationSuite,
    pendingMessage: (mutation, { market }) =>
      t`Withdrawing... ${formatTokenAmounts(market, { userBorrowed: mutation.withdrawAmount })}`,
    successMessage: (mutation, { market }) =>
      t`Withdraw successful! ${formatTokenAmounts(market, { userBorrowed: mutation.withdrawAmount })}`,
    mutationTokenAddresses: (_variables, { market }) => [
      getTokens(market).borrowToken.address,
      requireVault(market).addresses.vault as Address,
    ],
    ...props,
  })

  const onSubmit = useCallback(
    // eslint-disable-next-line @typescript-eslint/require-await -- Existing violation before enabling this rule.
    async ({ withdrawAmount = '0', userVaultShares = '0', isFull, ...form }: WithdrawForm) =>
      mutate({ ...form, userVaultShares, withdrawAmount, isFull } as WithdrawMutation),
    [mutate],
  )

  return { onSubmit, mutate, error, isPending }
}
