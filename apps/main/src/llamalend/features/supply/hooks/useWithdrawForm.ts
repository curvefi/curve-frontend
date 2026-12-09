import { useConnection } from 'wagmi'
import { useMaxWithdrawTokenValues } from '@/llamalend/features/supply/hooks/useMaxWithdraw'
import type { LlamaNetwork } from '@/llamalend/llamalend.types'
import { useWithdrawMutation } from '@/llamalend/mutations/withdraw.mutation'
import { useWithdrawExpectedVaultShares } from '@/llamalend/queries/supply/supply-expected-vault-shares.query'
import {
  type WithdrawCalculatedValues,
  type WithdrawFormValues,
  withdrawFormValidationSuite,
} from '@/llamalend/queries/validation/supply.validation'
import type { IChainId as LlamaChainId } from '@curvefi/llamalend-api/lib/interfaces'
import type { UserMarketParams } from '@evm-ui/queries/query-types'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { useMarketContext } from '../../market-context'

const userDefaultValues = { withdrawAmount: undefined }

export const useWithdrawForm = <ChainId extends LlamaChainId>({ network }: { network: LlamaNetwork<ChainId> }) => {
  const { marketId, marketQuery, tokens } = useMarketContext<ChainId>()
  const { address: userAddress } = useConnection()
  const { chainId } = network
  const { borrowToken } = tokens

  const inputs = useFormValues<WithdrawFormValues, UserMarketParams<ChainId>>({
    defaultValues: userDefaultValues,
    context: { chainId, marketId, userAddress },
  })
  const {
    maxWithdrawAmount: max,
    maxStakedShares,
    userVaultShares,
    isFull,
  } = useMaxWithdrawTokenValues({ params: inputs.params })
  const expectedWithdrawShares = useWithdrawExpectedVaultShares({
    ...inputs.params,
    userVaultShares: userVaultShares.data,
    isFull: isFull.data,
  })

  const {
    onSubmit,
    isPending,
    error: withdrawError,
  } = useWithdrawMutation({ marketId, network, onReset: () => inputs.reset(userDefaultValues), userAddress })

  const form = useFormValidation<WithdrawFormValues, UserMarketParams<ChainId>, WithdrawCalculatedValues>({
    inputs,
    validation: withdrawFormValidationSuite,
    computed: { maxWithdrawAmount: max, userVaultShares, expectedWithdrawShares, isFull },
    isSubmitting: isPending,
    disabled: isFull.isLoading,
  })

  return {
    form,
    isPending,
    isLoading: marketQuery.isLoading || form.isLoading,
    onSubmit: form.handleSubmit(onSubmit),
    userAddress,
    borrowToken,
    withdrawError: withdrawError ?? form.error,
    max,
    maxStakedShares,
    isFull,
  }
}
