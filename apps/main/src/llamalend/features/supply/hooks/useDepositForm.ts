import { useConnection } from 'wagmi'
import { useMarketAlert } from '@/llamalend/features/market-list/hooks/useMarketAlert'
import { useMaxDepositTokenValues } from '@/llamalend/features/supply/hooks/useMaxDeposit'
import type { LlamaNetwork } from '@/llamalend/llamalend.types'
import { useDepositMutation } from '@/llamalend/mutations/deposit.mutation'
import { useDepositIsApproved } from '@/llamalend/queries/supply/supply-deposit-approved.query'
import {
  type DepositCalculatedValues,
  type DepositFormValues,
  depositFormValidationSuite,
} from '@/llamalend/queries/validation/supply.validation'
import { useLowSolvencyAction } from '@/llamalend/widgets/action-card/hooks/useLowSolvencyAction'
import { marketFormActions } from '@/llamalend/widgets/action-card/marketFormActions'
import type { IChainId as LlamaChainId } from '@curvefi/llamalend-api/lib/interfaces'
import type { UserMarketParams } from '@evm-ui/queries/query-types'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { q } from '@ui/features/queries/util'
import { useMarketContext } from '../../market-context'

const userDefaultValues = { depositAmount: undefined }

export const useDepositForm = <ChainId extends LlamaChainId>({ network }: { network: LlamaNetwork<ChainId> }) => {
  const { marketId, marketQuery, controllerAddress, tokens, marketType } = useMarketContext<ChainId>()
  const { address: userAddress } = useConnection()
  const { chainId } = network
  const marketAlert = useMarketAlert(chainId, controllerAddress, marketType)
  const lowSolvency = useLowSolvencyAction({ controllerAddress, marketType, chainId })
  const disabledAlert = (marketAlert?.isDepositDisabled ? marketAlert : undefined) ?? lowSolvency.disabledAlert

  const { borrowToken } = tokens

  const inputs = useFormValues<DepositFormValues, UserMarketParams<ChainId>>({
    defaultValues: userDefaultValues,
    context: { chainId, marketId, userAddress },
  })
  const max = useMaxDepositTokenValues({ params: inputs.params, borrowToken: borrowToken?.address })

  const {
    onSubmit: deposit,
    isPending,
    error: depositError,
  } = useDepositMutation({ marketId, network, onReset: () => inputs.reset(userDefaultValues), userAddress })

  const form = useFormValidation<DepositFormValues, UserMarketParams<ChainId>, DepositCalculatedValues>({
    inputs,
    validation: depositFormValidationSuite,
    computed: { maxDepositAmount: max },
    isSubmitting: isPending,
    disabled: !!disabledAlert,
  })

  const { onSubmit, solvencyModal, ...formActions } = marketFormActions({
    handleSubmit: form.handleSubmit,
    lowSolvency,
    onConfirmed: deposit,
  })

  return {
    form,
    isPending,
    isLoading: marketQuery.isLoading || form.isLoading || formActions.isLoading,
    onSubmit,
    userAddress,
    borrowToken,
    error: formActions.error ?? depositError ?? form.error,
    max,
    isApproved: q(useDepositIsApproved(form.params)),
    disabledAlert,
    solvencyModal,
  }
}
