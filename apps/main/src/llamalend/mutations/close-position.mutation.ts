import { useConfig } from 'wagmi'
import type { MarketMutationContext, SlippageParams } from '@/llamalend/llamalend.types'
import { useMarketMutation } from '@/llamalend/mutations/useMarketMutation'
import { fetchCloseIsApproved } from '@/llamalend/queries/close-loan/close-loan-is-approved.query'
import { getLoanImplementation } from '@/llamalend/queries/market/market.query-helpers'
import { closeLoanValidationSuite } from '@/llamalend/queries/validation/manage-loan.validation'
import type { IChainId as LlamaChainId, INetworkName as LlamaNetworkId } from '@curvefi/llamalend-api/lib/interfaces'
import type { EmptyParams } from '@evm-ui/queries/query-types'
import { waitForApproval } from '@evm-ui/utils'
import type { Hex } from '@primitives/address.utils'
import { t } from '@ui/lib/i18n'

type ClosePositionContext = MarketMutationContext & SlippageParams

type ClosePositionOptions = {
  context: ClosePositionContext
  network: { blockchainId: LlamaNetworkId; chainId: LlamaChainId }
  onReset: () => void
}

/** Closes the user's market position through self-liquidation. */
export const useClosePositionMutation = (options: ClosePositionOptions) => {
  const config = useConfig()
  const { chainId, marketId, userAddress } = options.context
  const { mutate, error, isPending } = useMarketMutation<EmptyParams, ClosePositionContext>({
    ...options,
    isLoanAction: true,
    mutationKey: [{ chainId, marketId, userAddress, name: 'close-position' }] as const,
    mutationFn: async (variables, { market }) => {
      await waitForApproval({
        isApproved: async () => await fetchCloseIsApproved(variables, { staleTime: 0 }),
        onApprove: async () => (await getLoanImplementation(market).selfLiquidateApprove()) as Hex[],
        message: t`Approved closing position`,
        config,
      })
      return { hash: (await getLoanImplementation(market).selfLiquidate(Number(variables.slippage))) as Hex }
    },
    pendingMessage: () => t`Closing position...`,
    successMessage: () => t`Position closed successfully!`,
    validationSuite: closeLoanValidationSuite,
  })

  return { onSubmit: mutate, error, isPending }
}
