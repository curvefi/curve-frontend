import { type Address, isAddressEqual, zeroAddress } from 'viem'
import type { Config } from 'wagmi'
import type { PoolTemplate } from '@curvefi/api/lib/pools'
import type { CurveApi } from '@evm-ui/features/connect-wallet/lib/types'
import { fetchTokenBalance, useTokenBalance } from '@evm-ui/hooks/useTokenBalance'
import { maybes } from '@primitives/objects.utils'
import { combineQueryState } from '@ui/features/queries/combine'
import { q } from '@ui/features/queries/util'
import { decimalSum } from '@ui/lib/decimal'

/** Helper function to get deposit token addresses with correct type for a given pool template to use with usePoolTokenDepositBalances */
export const getPoolDepositTokenAddresses = (pool: PoolTemplate | undefined) => ({
  lpTokenAddress: pool?.lpToken as Address | undefined,
  gaugeAddress: pool?.gauge.address as Address | undefined,
})

/** Hook to get lp token and possible gauge token balances */
export const usePoolTokenDepositBalances = ({
  chainId,
  userAddress,
  lpTokenAddress,
  gaugeAddress,
}: {
  chainId: number
  userAddress: Address | undefined
  lpTokenAddress: Address | undefined
  gaugeAddress: Address | undefined
}) => {
  const hasGauge = gaugeAddress != null && !isAddressEqual(gaugeAddress, zeroAddress)
  const lpTokenBalance = q(useTokenBalance({ chainId, userAddress, tokenAddress: lpTokenAddress }))
  const gaugeTokenBalance = q(useTokenBalance({ chainId, userAddress, tokenAddress: gaugeAddress }, hasGauge))
  const balances = hasGauge ? [lpTokenBalance.data, gaugeTokenBalance.data] : [lpTokenBalance.data]
  const lpTokenTotal = q({
    data: balances.some(Number) ? decimalSum(...balances) : maybes(balances, decimalSum),
    ...combineQueryState(lpTokenBalance, hasGauge ? gaugeTokenBalance : undefined),
  })
  return { hasGauge, lpTokenBalance, gaugeTokenBalance, lpTokenTotal }
}

/** Temporary imperative function for some zustand slices */
export const fetchPoolLpTokenBalance = (config: Config, curve: CurveApi, poolAddress: Address) =>
  fetchTokenBalance(config, {
    chainId: curve?.chainId,
    userAddress: curve.signerAddress,
    tokenAddress: curve.getPool(poolAddress).lpToken as Address,
  })
