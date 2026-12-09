import { type Address, isAddressEqual, zeroAddress } from 'viem'
import type { Config } from 'wagmi'
import type { PoolTemplate } from '@curvefi/api/lib/pools'
import type { CurveApi } from '@evm-ui/features/connect-wallet/lib/types'
import { fetchTokenBalance, useTokenBalance } from '@evm-ui/hooks/useTokenBalance'
import { q } from '@ui/features/queries/util'

/** Helper function to get deposit token addresses with correct type for a given pool template to use with usePoolTokenDepositBalances */
export const getPoolDepositTokenAddresses = (pool: PoolTemplate | undefined) => ({
  lpTokenAddress: pool?.lpToken as Address | undefined,
  gaugeAddress: pool?.gauge.address as Address | undefined,
})

/** Hook to get lp token and possible gauge token balances */
export function usePoolTokenDepositBalances({
  chainId,
  userAddress,
  lpTokenAddress,
  gaugeAddress,
}: {
  chainId: number
  userAddress: Address | undefined
  lpTokenAddress: Address | undefined
  gaugeAddress: Address | undefined
}) {
  const hasGauge = gaugeAddress != null && !isAddressEqual(gaugeAddress, zeroAddress)
  return {
    hasGauge,
    lpTokenBalance: q(useTokenBalance({ chainId, userAddress, tokenAddress: lpTokenAddress })),
    gaugeTokenBalance: q(useTokenBalance({ chainId, userAddress, tokenAddress: gaugeAddress }, hasGauge)),
  }
}

/** Temporary imperative function for some zustand slices */
export const fetchPoolLpTokenBalance = (config: Config, curve: CurveApi, poolAddress: Address) =>
  fetchTokenBalance(config, {
    chainId: curve?.chainId,
    userAddress: curve.signerAddress,
    tokenAddress: curve.getPool(poolAddress).lpToken as Address,
  })
