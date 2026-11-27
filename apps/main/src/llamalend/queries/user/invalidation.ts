import { invalidateUserVaultEventsQuery } from '@/llamalend/features/user-position-history/queries/user-vault-events'
import { getMarket, getVaultAddress, isLendMarket } from '@/llamalend/llama.utils'
import type { IChainId } from '@curvefi/llamalend-api/lib/interfaces'
import type { LendMarketTemplate } from '@curvefi/llamalend-api/lib/lendMarkets'
import type { UserContractQuery, UserMarketQuery } from '@evm-ui/queries/query-types'
import { queryClient } from '@ui/features/queries/query-client'
import { invalidateUserLendingSupplies, invalidateAllUserLendingVaults } from '../market-list/lending-vaults'
import { invalidateAllUserMintMarkets } from '../market-list/mint-markets'

/**
 * Invalidates all market and user-position queries after a mutation.
 * Match the chain and market to cover all their queries, since a user action can change the whole market.
 * The collateral events are left out: after a transaction they're refetched with its hash, see `refetchUserCollateralEventsWithTx`.
 */
export const invalidateAllUserMarketDetails = ({
  marketId,
  blockchainId,
  userAddress,
  chainId,
}: UserMarketQuery<IChainId> & Pick<UserContractQuery, 'blockchainId'>) => {
  const market = getMarket(marketId)
  ;(market as LendMarketTemplate)?.userPosition?.clearCache?.()
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: [{ chainId, marketId }] }),
    isLendMarket(market) &&
      invalidateUserVaultEventsQuery({ userAddress, blockchainId, contractAddress: getVaultAddress(market) }),
    invalidateAllUserMintMarkets(userAddress),
    invalidateAllUserLendingVaults(userAddress),
    invalidateUserLendingSupplies({ userAddress }),
  ])
}
