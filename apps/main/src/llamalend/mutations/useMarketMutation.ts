import { useConfig, useConnection } from 'wagmi'
import { invalidateUserCollateralEvents } from '@/llamalend/features/user-position-history/hooks/useUserCollateralEvents'
import { invalidateAllUserMarketDetails } from '@/llamalend/queries/user/invalidation'
import type { IChainId as LlamaChainId, INetworkName as LlamaNetworkId } from '@curvefi/llamalend-api/lib/interfaces'
import { useCurve } from '@evm-ui/features/connect-wallet'
import { invalidateTokenBalances } from '@evm-ui/hooks/useTokenBalance'
import { type TransactionContext, useEvmMutation, type EvmMutationOptions } from '@evm-ui/queries/useEvmMutation'
import type { Address } from '@primitives/address.utils'
import { type Nullish, assert } from '@primitives/objects.utils'
import { getControllerAddress, getMarket, getTokens, updateUserEventsApi } from '../llama.utils'
import type { MarketTemplate } from '../llamalend.types'

/** Context created in onMutate, extends the base transaction context with market and api */
type MarketContext = TransactionContext & {
  llamaApi: NonNullable<ReturnType<typeof useCurve>['llamaApi']>
  market: MarketTemplate
  userAddress: Address
}

// Default market's collateral and borrow token addresses to invalidate after mutations.
const getDefaultAddresses = (market: MarketTemplate) => {
  const { collateralToken, borrowToken } = getTokens(market)
  return [collateralToken.address, borrowToken.address]
}

type MarketMutationOptions<TVariables extends object> = Omit<
  EvmMutationOptions<TVariables, MarketContext>,
  'buildContext' | 'validationParams'
>

/**
 * Custom hook for handling market-related mutations with automatic wallet and API validation.
 * Wraps `useTransactionMutation` and adds market context, cache invalidation,
 * and user event tracking.
 */
export function useMarketMutation<TVariables extends object>({
  network: { chainId, blockchainId },
  marketId,
  onSuccess,
  mutationTokenAddresses,
  ...options
}: MarketMutationOptions<TVariables> & {
  /** The market id */
  marketId: string | Nullish
  /** The current network config */
  network: { blockchainId: LlamaNetworkId; chainId: LlamaChainId }
  /** Token balances affected by the mutation that should be refetched after success. Defaults to market collateral + borrow tokens. */
  mutationTokenAddresses?: (variables: TVariables, context: MarketContext) => Address[] | undefined
}) {
  const { llamaApi } = useCurve()
  const { address: userAddress } = useConnection()
  const config = useConfig()

  return useEvmMutation<TVariables, MarketContext>({
    ...options,
    validationParams: { chainId, marketId, userAddress },
    buildContext: (_variables, baseContext) => ({
      ...baseContext,
      llamaApi: assert(llamaApi, 'Missing llamalend api'),
      market: getMarket(assert(marketId, 'Missing llama market ID')),
      userAddress: assert(userAddress, 'Missing userAddress'),
    }),
    onSuccess: async (data, receipt, variables, context) => {
      const { market, wallet, userAddress } = context
      const tokenAddresses = mutationTokenAddresses?.(variables, context) ?? getDefaultAddresses(market)
      const contractAddress = getControllerAddress(market)

      await Promise.allSettled([
        // The backend imports the tx before responding: refetch the events only then, or they miss the new tx
        updateUserEventsApi(wallet, { blockchainId }, market, receipt.transactionHash).finally(() =>
          invalidateUserCollateralEvents({ userAddress, contractAddress, blockchainId }),
        ),
        invalidateAllUserMarketDetails({ chainId, marketId: market.id, userAddress, contractAddress, blockchainId }),
        invalidateTokenBalances(config, { chainId, userAddress, tokenAddresses }),
      ])

      await onSuccess?.(data, receipt, variables, context)
    },
  })
}
