import { erc4626Abi, formatUnits } from 'viem'
import { getWagmiConfig } from '@evm-ui/features/connect-wallet/lib/wagmi/wagmi-config'
import { SCRVUSD_VAULT_ADDRESS } from '@evm-ui/utils'
import { Chain } from '@primitives/network.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'
import { readContract } from '@wagmi/core'

/** crvUSD held by the scrvUSD vault, read on-chain. */
export const { useQuery: useScrvUsdStaked } = queryFactory({
  category: 'analytics.chart',
  queryKey: () => ({ name: 'scrvusd-staked' }) as const,
  queryFn: async () => {
    const config = getWagmiConfig()
    if (!config) throw new Error('Wagmi config is not initialized')
    const assets = await readContract(config, {
      chainId: Chain.Ethereum,
      address: SCRVUSD_VAULT_ADDRESS,
      abi: erc4626Abi,
      functionName: 'totalAssets',
    })
    return Number(formatUnits(assets, 18))
  },
  validationSuite: EmptyValidationSuite,
})
