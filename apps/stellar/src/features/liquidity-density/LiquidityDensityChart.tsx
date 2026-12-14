import { useState } from 'react'
import { asAddress } from '@/stellar/features/connect-wallet/address'
import { useWallet } from '@/stellar/features/connect-wallet/useWallet'
import type { PoolQuery } from '@/stellar/queries/query-types'
import type { V2PoolDetails } from '@curvefi/prices-api/pools'
import { PoolLiquidityDensityChart } from '@ui/features/pools/liquidity-density/PoolLiquidityDensityChart'
import type { LiquidityPair } from '@ui/features/pools/liquidity-density/types'
import type { QueryProp } from '@ui/features/queries/util'
import { usePoolLiquidityDensity } from './hooks/usePoolLiquidityDensity'

export const LiquidityDensityChart = ({ apiPool, ...params }: PoolQuery & { apiPool: QueryProp<V2PoolDetails> }) => {
  const { address, isConnected, isConnecting, connect } = useWallet()
  const [pair, setPair] = useState<LiquidityPair>([1, 0])
  const { coins, ...density } = usePoolLiquidityDensity(params, apiPool, pair)

  return (
    <PoolLiquidityDensityChart
      {...density}
      coins={coins.data}
      pair={pair}
      setPair={setPair}
      isLoading={coins.isLoading}
      userAddress={asAddress(address)}
      isConnected={isConnected}
      isConnecting={isConnecting}
      connect={connect}
    />
  )
}
