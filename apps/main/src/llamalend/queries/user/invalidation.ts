import {
  invalidateUserCollateralEvents,
  refetchUserCollateralEventsWithTx,
} from '@/llamalend/features/user-position-history/hooks/useUserCollateralEvents'
import { invalidateUserVaultEventsQuery } from '@/llamalend/features/user-position-history/queries/user-vault-events'
import { getControllerAddress, getMarket, getVaultAddress, isLendMarket } from '@/llamalend/llama.utils'
import type { IChainId } from '@curvefi/llamalend-api/lib/interfaces'
import type { LendMarketTemplate } from '@curvefi/llamalend-api/lib/lendMarkets'
import type { UserContractQuery, UserMarketQuery } from '@evm-ui/queries/query-types'
import { MarketType } from '@evm-ui/types/market'
import type { Hex } from '@primitives/address.utils'
import { queryClient } from '@ui/features/queries/query-client'
import { invalidateUserLendingSupplies, invalidateAllUserLendingVaults } from '../market-list/lending-vaults'
import { invalidateAllUserMintMarkets } from '../market-list/mint-markets'

/**
 * Invalidates all market and user-position queries after a mutation.
 * Match the chain and market to cover all their queries, since a user action can change the whole market.
 * With `txHash`, the collateral events are reloaded through it, so they include that transaction.
 */
export const invalidateAllUserMarketDetails = ({
  marketId,
  blockchainId,
  userAddress,
  chainId,
  txHash,
}: UserMarketQuery<IChainId> & Pick<UserContractQuery, 'blockchainId'> & { txHash?: Hex }) => {
  const market = getMarket(marketId)
  const eventsParams = { userAddress, blockchainId, contractAddress: getControllerAddress(market) }
  ;(market as LendMarketTemplate)?.userPosition?.clearCache?.()
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: [{ chainId, marketId }] }),
    txHash
      ? refetchUserCollateralEventsWithTx(
          isLendMarket(market) ? MarketType.Lend : MarketType.Mint,
          eventsParams,
          txHash,
        )
      : invalidateUserCollateralEvents(eventsParams),
    isLendMarket(market) &&
      invalidateUserVaultEventsQuery({ userAddress, blockchainId, contractAddress: getVaultAddress(market) }),
    invalidateAllUserMintMarkets(userAddress),
    invalidateAllUserLendingVaults(userAddress),
    invalidateUserLendingSupplies({ userAddress }),
  ])
}
