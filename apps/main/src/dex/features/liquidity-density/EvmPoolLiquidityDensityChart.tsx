import { useConnection } from 'wagmi'
import { usePoolContext } from '@/dex/features/pool-context'
import { useWallet } from '@evm-ui/features/connect-wallet'
import { mapQuery, q } from '@ui/features/queries/util'
import { useLiquidityPair } from './hooks/useLiquidityPair'
import { usePoolLiquidityDensity } from './hooks/usePoolLiquidityDensity'
import { PoolLiquidityDensityChart } from './PoolLiquidityDensityChart'

export const EvmPoolLiquidityDensityChart = () => {
  const { address: userAddress, isConnected, isConnecting } = useConnection()
  const { connect } = useWallet()
  const { pool } = usePoolContext()
  // Density uses wrapped balances even when the form shows underlying coins.
  const coins = mapQuery(pool, pool => pool.wrappedCoins)
  const pairSelection = useLiquidityPair(coins.data)
  const { inputTokenUsdPrice, outputTokenUsdPrice, ...density } = usePoolLiquidityDensity(pairSelection.pair)

  return (
    <PoolLiquidityDensityChart
      coins={coins}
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
