import { useConfig } from 'wagmi'
import { invalidateAllUserMarketDetails } from '@/llamalend/queries/user/invalidation'
import type { IChainId as LlamaChainId, INetworkName as LlamaNetworkId } from '@curvefi/llamalend-api/lib/interfaces'
import { useCurve } from '@evm-ui/features/connect-wallet'
import { invalidateTokenBalances } from '@evm-ui/hooks/useTokenBalance'
import {
  type TransactionContext,
  type TransactionResult,
  useEvmMutation,
  type EvmMutationOptions,
} from '@evm-ui/queries/useEvmMutation'
import type { Address } from '@primitives/address.utils'
import { assert } from '@primitives/objects.utils'
import { getMarket, getTokens } from '../llama.utils'
import type { MarketMutationContext, MarketTemplate } from '../llamalend.types'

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

type MarketMutationOptions<TVariables extends object, TParams extends object> = Omit<
  EvmMutationOptions<TVariables & TParams, MarketContext, TransactionResult, TParams>,
  'buildContext'
>

/**
 * Custom hook for handling market-related mutations with automatic wallet and API validation.
 * Wraps `useTransactionMutation` and adds market context, cache invalidation,
 * and user event tracking.
 */
export function useMarketMutation<
  TVariables extends object,
  TParams extends MarketMutationContext = MarketMutationContext,
>({
  network: { blockchainId },
  syncWithChain,
  mutationTokenAddresses,
  isLoanAction,
  ...options
}: MarketMutationOptions<TVariables, TParams> & {
  /** The current network config */
  network: { blockchainId: LlamaNetworkId; chainId: LlamaChainId }
  /** Token balances affected by the mutation that should be refetched after success. Defaults to market collateral + borrow tokens. */
  mutationTokenAddresses?: (variables: TVariables & TParams, context: MarketContext) => Address[] | undefined
  /** Changes the user's loan, so the prices API imports the transaction before the loan history reloads */
  isLoanAction: boolean
}) {
  const { llamaApi } = useCurve()
  const config = useConfig()

  return useEvmMutation<TVariables, MarketContext, TransactionResult, TParams>({
    ...options,
    buildContext: ({ marketId, userAddress }, baseContext) => ({
      ...baseContext,
      llamaApi: assert(llamaApi, 'Missing llamalend api'),
      market: getMarket(assert(marketId, 'Missing llama market ID')),
      userAddress: assert(userAddress, 'Missing userAddress'),
    }),
    syncWithChain: async (data, receipt, variables, context) => {
      const { market, userAddress } = context
      const tokenAddresses = mutationTokenAddresses?.(variables, context) ?? getDefaultAddresses(market)

      await Promise.allSettled([
        invalidateAllUserMarketDetails({
          chainId: variables.chainId,
          marketId: market.id,
          userAddress,
          blockchainId,
          txHash: isLoanAction ? receipt.transactionHash : undefined,
        }),
        invalidateTokenBalances(config, { chainId: variables.chainId, userAddress, tokenAddresses }),
      ])

      await syncWithChain?.(data, receipt, variables, context)
    },
  })
}
