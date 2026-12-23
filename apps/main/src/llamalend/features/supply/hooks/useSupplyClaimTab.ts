import { useMemo } from 'react'
import { useConnection } from 'wagmi'
import type { LlamaNetwork } from '@/llamalend/llamalend.types'
import { useClaimCrvMutation, useClaimRewardsMutation } from '@/llamalend/mutations/claim.mutation'
import type { IChainId as LlamaChainId } from '@curvefi/llamalend-api/lib/interfaces'
import type { UserMarketParams } from '@evm-ui/queries/query-types'
import { q } from '@ui/features/queries/util'
import { useCurveTable } from '@ui/features/tables/data-table.utils'
import { useMarketContext } from '../../market-context'
import { CLAIM_TAB_COLUMNS } from '../components/columns/column.definitions'
import { useClaimableTokens } from './useClaimableTokens'

export const useSupplyClaimTab = <ChainId extends LlamaChainId>({ network }: { network: LlamaNetwork<ChainId> }) => {
  const { marketId, marketQuery, crvTokenAddress } = useMarketContext<ChainId>()
  const { address: userAddress } = useConnection()
  const { chainId } = network

  const params = useMemo(
    (): UserMarketParams<ChainId> => ({ chainId, marketId, userAddress }),
    [chainId, marketId, userAddress],
  )

  const {
    claimableTokens,
    totalNotionals,
    isClaimablesLoading,
    claimableCrvError,
    claimableRewardsError,
    usdRateLoading,
    usdRateError,
    hasClaimableCrv,
    hasClaimableRewards,
    rewardTokenAddresses,
  } = useClaimableTokens({ params, crvAddress: crvTokenAddress })

  const tableData = useMemo(
    () => claimableTokens.map(token => ({ ...token, blockchainId: network.blockchainId })),
    [claimableTokens, network.blockchainId],
  )

  const table = useCurveTable({
    columns: CLAIM_TAB_COLUMNS,
    query: q({
      data: tableData,
      isLoading: isClaimablesLoading,
      error: claimableCrvError ?? claimableRewardsError ?? null,
    }),
  })

  const {
    onSubmit: onSubmitCrv,
    isPending: isClaimCrvPending,
    error: claimCrvError,
  } = useClaimCrvMutation({ marketId, network, userAddress, crvTokenAddress })
  const {
    onSubmit: onSubmitRewards,
    isPending: isClaimRewardsPending,
    error: claimRewardsError,
  } = useClaimRewardsMutation({ marketId, network, userAddress, rewardTokenAddresses })

  return {
    params,
    claimableTokens,
    totalNotionals,
    usdRateLoading,
    isCrvDisabled: [!hasClaimableCrv, !!claimableCrvError, claimableTokens.length === 0].some(Boolean),
    isRewardsDisabled: [!hasClaimableRewards, !!claimableRewardsError, claimableTokens.length === 0].some(Boolean),
    isLoading: isClaimablesLoading,
    userAddress,
    table,
    onSubmitCrv,
    onSubmitRewards,
    isCrvPending: isClaimCrvPending,
    isRewardsPending: isClaimRewardsPending,
    isCrvLoading: isClaimCrvPending || marketQuery.isLoading,
    isRewardsLoading: isClaimRewardsPending || marketQuery.isLoading,
    error: claimCrvError ?? claimRewardsError ?? claimableCrvError ?? claimableRewardsError ?? usdRateError,
  }
}
