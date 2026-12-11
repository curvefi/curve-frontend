import { useConnection, useSimulateContract, useWriteContract } from 'wagmi'
import { Chain } from '@primitives/network.utils'
import { DEFAULT_DECIMALS } from '@primitives/objects.utils'
import { fallbackQ, mapQuery, q } from '@ui/features/queries/util'
import { fromWei } from '@ui/lib/decimal'
import { abi as pegkeeperAbi } from '../abi/pegkeeper'
import { usePegkeeperData } from '../queries/pegkeeper.query'
import type { PegKeeper } from '../types'

export function usePegkeeper({ address, pool: { address: poolAddress } }: PegKeeper) {
  const { isConnected } = useConnection()
  const metrics = usePegkeeperData({ pegkeeperAddress: address, poolAddress })

  // The estimate_caller_profit view is approximate by design. Simulate update() from the connected wallet.
  const simulation = useSimulateContract({
    chainId: Chain.Ethereum,
    abi: pegkeeperAbi,
    address,
    functionName: 'update',
    query: {
      enabled: isConnected,
      retry: false, // If it fails it's most likely because the profit is actually zero
      select: ({ result }) => fromWei(result, DEFAULT_DECIMALS),
    },
  })

  // Contract simulation is more accurate than the estimation, but not always available.
  const estCallerProfit = fallbackQ(
    q(simulation),
    mapQuery(metrics, data => data.estimatedProfit),
  )

  const { mutate, isPending: isRebalancing } = useWriteContract()

  return {
    rate: mapQuery(metrics, data => data.rate),
    debt: mapQuery(metrics, data => data.debt),
    estCallerProfit,
    debtCeiling: mapQuery(metrics, data => data.debtCeiling),
    rebalance: () =>
      mutate(
        { chainId: Chain.Ethereum, abi: pegkeeperAbi, address, functionName: 'update' },
        { onSuccess: () => void Promise.all([metrics.refetch(), simulation.refetch()]) },
      ),
    isRebalancing,
  }
}
