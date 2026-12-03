import { useConnection } from 'wagmi'
import { usePoolContext } from '@/dex/features/pool-context'
import { useWallet } from '@evm-ui/features/connect-wallet'
import { useLiquidityPair } from '@ui/features/pools/liquidity-density/hooks/useLiquidityPair'
import { PoolLiquidityDensityChart } from '@ui/features/pools/liquidity-density/PoolLiquidityDensityChart'
import { q } from '@ui/features/queries/util'
import { usePoolLiquidityDensity } from './hooks/usePoolLiquidityDensity'

export const LiquidityDensityChart = () => {
  const { address: userAddress, isConnected, isConnecting } = useConnection()
  const { connect } = useWallet()
  const { pool } = usePoolContext()
  // Density uses wrapped balances even when the form shows underlying coins.
  const pairSelection = useLiquidityPair(pool.data?.wrappedCoins)
  const { inputTokenUsdPrice, outputTokenUsdPrice, ...density } = usePoolLiquidityDensity(pairSelection.pair)

  return (
    <PoolLiquidityDensityChart
      isLoading={pool.isLoading}
      pairSelection={pairSelection}
      {...density}
      inputTokenUsdPrice={q(inputTokenUsdPrice)}
      outputTokenUsdPrice={q(outputTokenUsdPrice)}
      userAddress={userAddress}
      isConnected={isConnected}
      isConnecting={isConnecting}
      connect={connect}
    />
  )
}
