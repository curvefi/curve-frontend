import { useConnection } from 'wagmi'
import { usePoolContext } from '@/dex/features/pool-context'
import { getPoolDepositTokenAddresses, usePoolTokenDepositBalances } from '@/dex/hooks/usePoolTokenDepositBalances'
import { getToken, useTokens } from '@/dex/queries/tokens.query'
import { useUserPoolBalancesQuery } from '@/dex/queries/user-pool-balances.query'
import { useUserPoolBoostQuery } from '@/dex/queries/user-pool-boost.query'
import { useUserPoolLiquidityUsdQuery } from '@/dex/queries/user-pool-liquidity-usd.query'
import { useUserPoolShareQuery } from '@/dex/queries/user-pool-share.query'
import { useWallet } from '@evm-ui/features/connect-wallet'
import { isLiteChain } from '@evm-ui/features/connect-wallet/lib/wagmi/chains'
import { zip } from '@primitives/array.utils'
import { maybe } from '@primitives/objects.utils'
import type { PoolPositionDetailsData } from '@ui/features/pools/position-details/types'
import { combineQueries, combineQueryState } from '@ui/features/queries/combine'
import { mapQuery, q, toQuery } from '@ui/features/queries/util'
import { decimalPercent, decimalSum } from '@ui/lib/decimal'

export const usePoolPositionDetails = (): PoolPositionDetailsData => {
  const { chainId, blockchainId, pool, poolAddress, tokenAddresses } = usePoolContext()
  const { address: userAddress, isConnecting, isConnected } = useConnection()
  const { connect } = useWallet()
  const tokens = useTokens({ chainId })

  const { lpTokenBalance, gaugeTokenBalance } = usePoolTokenDepositBalances({
    chainId,
    userAddress,
    ...getPoolDepositTokenAddresses(pool.data),
  })

  // Only declare an empty position after all applicable balances have resolved.
  const lpTokenTotal = {
    data: (lpTokenBalance.data || gaugeTokenBalance.data) && decimalSum(lpTokenBalance.data, gaugeTokenBalance.data),
    ...combineQueryState(lpTokenBalance, gaugeTokenBalance),
  }
  const hasPosition = maybe(lpTokenTotal.data, balance => Number(balance) > 0)
  const showBoost = !isLiteChain(chainId)

  const queryParams = { chainId, poolAddress, userAddress }
  const userBalances = useUserPoolBalancesQuery(queryParams, hasPosition === true)
  const userLiquidityUsd = useUserPoolLiquidityUsdQuery(queryParams, hasPosition === true)
  const userShare = useUserPoolShareQuery(queryParams, hasPosition === true)
  const userBoost = useUserPoolBoostQuery(queryParams, hasPosition === true && showBoost)

  const stakedPercent = combineQueries([gaugeTokenBalance, lpTokenTotal], decimalPercent)
  const unstakedPercent = combineQueries([lpTokenBalance, lpTokenTotal], decimalPercent)

  return {
    blockchainId,
    wallet: { address: userAddress, isConnecting, isConnected, connect },
    hasPosition,
    marketParticipation: {
      stakedBalance: gaugeTokenBalance,
      stakedPercent,
      unstakedBalance: lpTokenBalance,
      unstakedPercent,
      userLpShare: mapQuery(userShare, ({ lpShare }) => lpShare),
    },
    metrics: { ...(showBoost && { boost: q(userBoost) }), lpTokenTotal, positionValue: q(userLiquidityUsd) },
    rows: combineQueries([tokenAddresses, userBalances], (addresses, balances) =>
      zip(addresses, balances).map(([address, amount]) => ({
        address,
        symbol: mapQuery(tokens, tokens => getToken(tokens, address)?.symbol),
        amount: toQuery(amount, userBalances),
      })),
    ),
  }
}
