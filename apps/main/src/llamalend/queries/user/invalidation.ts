import { invalidateUserCollateralEvents } from '@/llamalend/features/user-position-history/hooks/useUserBorrowEvents'
import { invalidateUserVaultEventsQuery } from '@/llamalend/features/user-position-history/queries/user-vault-events'
import { getControllerAddress, getMarket, getMarketType, getVaultAddress, isLendMarket } from '@/llamalend/llama.utils'
import type { MarketTemplate } from '@/llamalend/llamalend.types'
import type { IChainId } from '@curvefi/llamalend-api/lib/interfaces'
import type { LendMarketTemplate } from '@curvefi/llamalend-api/lib/lendMarkets'
import type { UserContractQuery, UserMarketQuery } from '@evm-ui/queries/query-types'
import type { Hex } from '@primitives/address.utils'
import { queryClient } from '@ui/features/queries/query-client'
import { invalidateUserLendingSupplies, invalidateAllUserLendingVaults } from '../market-list/lending-vaults'
import { invalidateAllUserMintMarkets } from '../market-list/mint-markets'

/**
 * Invalidates all market and user-position queries after a mutation.
 * Match the chain and market to cover all their queries, since a user action can change the whole market.
 */
export const invalidateAllUserMarketDetails = ({
  market: marketOrId,
  blockchainId,
  userAddress,
  chainId,
  txHash,
}: Omit<UserMarketQuery<IChainId>, 'marketId'> &
  Pick<UserContractQuery, 'blockchainId'> & {
    /** The market or its id. After a transaction, pass the market itself: the user may have switched chain, so looking up the id would fail */
    market: MarketTemplate | string
    txHash?: Hex
  }) => {
  const market = getMarket(marketOrId)
  ;(market as LendMarketTemplate)?.userPosition?.clearCache?.()
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: [{ chainId, marketId: market.id }] }),
    invalidateUserCollateralEvents({
      marketType: getMarketType(market),
      userAddress,
      blockchainId,
      contractAddress: getControllerAddress(market),
      txHash,
    }),
    isLendMarket(market) &&
      invalidateUserVaultEventsQuery({ userAddress, blockchainId, contractAddress: getVaultAddress(market) }),
    invalidateAllUserMintMarkets(userAddress),
    invalidateAllUserLendingVaults(userAddress),
    invalidateUserLendingSupplies({ userAddress }),
  ])
}
