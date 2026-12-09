import { useConnection } from 'wagmi'
import { usePoolContext } from '@/dex/features/pool-context'
import { getPoolDepositTokenAddresses, usePoolTokenDepositBalances } from '@/dex/hooks/usePoolTokenDepositBalances'
import { getToken, useTokens } from '@/dex/queries/tokens.query'
import { useUserPoolBalancesQuery } from '@/dex/queries/user-pool-balances.query'
import { useUserPoolBoostQuery } from '@/dex/queries/user-pool-boost.query'
import { useUserPoolLiquidityUsdQuery } from '@/dex/queries/user-pool-liquidity-usd.query'
import { useUserPoolShareQuery } from '@/dex/queries/user-pool-share.query'
import { isLiteChain } from '@evm-ui/features/connect-wallet/lib/wagmi/chains'
import { zip } from '@primitives/array.utils'
import type { PoolPositionDetailsData } from '@ui/features/pools/position-details/types'
import { combineQueries } from '@ui/features/queries/combine'
import { mapQuery, q, toQuery } from '@ui/features/queries/util'
import { decimalPercent, decimalSum } from '@ui/lib/decimal'

export const usePoolPositionDetails = (): PoolPositionDetailsData => {
  const { chainId, pool, poolAddress, tokenAddresses } = usePoolContext()
  const { address: userAddress } = useConnection()
  const tokens = useTokens({ chainId })

  const { hasGauge, lpTokenBalance, gaugeTokenBalance } = usePoolTokenDepositBalances({
    chainId,
    userAddress,
    ...getPoolDepositTokenAddresses(pool.data),
  })

  const hasPosition = Number(lpTokenBalance.data) > 0 || Number(gaugeTokenBalance.data) > 0
  const showBoost = !isLiteChain(chainId)

  const queryParams = { chainId, poolAddress, userAddress }
  const userBalances = useUserPoolBalancesQuery(queryParams, hasPosition)
  const userLiquidityUsd = useUserPoolLiquidityUsdQuery(queryParams, hasPosition)
  const userShare = useUserPoolShareQuery(queryParams, hasPosition)
  const userBoost = useUserPoolBoostQuery(queryParams, hasPosition && showBoost)

  // If there's no gauge data, gaugeTokenBalance will be undefined and thus combineQueries will be undefined as well, despite user having a lpTokenBalance.
  const lpTokenTotal = hasGauge ? combineQueries([lpTokenBalance, gaugeTokenBalance], decimalSum) : lpTokenBalance
  const stakedPercent = combineQueries([gaugeTokenBalance, lpTokenTotal], decimalPercent)
  const unstakedPercent = combineQueries([lpTokenBalance, lpTokenTotal], decimalPercent)

  return {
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
