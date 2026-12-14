import { useState } from 'react'
import { useConnection } from 'wagmi'
import { usePoolContext } from '@/dex/features/pool-context'
import { useWallet } from '@evm-ui/features/connect-wallet'
import { PoolLiquidityDensityChart } from '@ui/features/pools/liquidity-density/PoolLiquidityDensityChart'
import type { LiquidityPair } from '@ui/features/pools/liquidity-density/types'
import { usePoolLiquidityDensity } from './hooks/usePoolLiquidityDensity'

export const LiquidityDensityChart = () => {
  const { address: userAddress, isConnected, isConnecting } = useConnection()
  const { connect } = useWallet()
  const { pool } = usePoolContext()
  // Density uses wrapped balances even when the form shows underlying coins.
  const coins = pool.data?.wrappedCoins
  // Default to pricing the second coin in the first.
  const [pair, setPair] = useState<LiquidityPair>([1, 0])

  return (
    <PoolLiquidityDensityChart
      {...usePoolLiquidityDensity(pair)}
      coins={coins}
      pair={pair}
      setPair={setPair}
      isLoading={pool.isLoading}
      userAddress={userAddress}
      isConnected={isConnected}
      isConnecting={isConnecting}
      connect={connect}
    />
  )
}
