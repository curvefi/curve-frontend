import { mainnet } from 'viem/chains'
import { abi as gaugeListerAbi } from '@/dao/abis/CurveGaugeLister'
import { requireWagmiConfig } from '@evm-ui/features/connect-wallet/lib/wagmi/wagmi-config'
import { CRVUSD, GAUGE_LISTER } from '@evm-ui/utils'
import { queryFactory } from '@ui/features/queries/factory'
import { fromWei } from '@ui/lib/decimal'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'
import { readContract } from '@wagmi/core'

export const { useQuery: useGaugeListingFee } = queryFactory({
  queryKey: () => ({ name: 'gauge-listing-fee' }) as const,
  category: 'dao.gaugeListing',
  validationSuite: EmptyValidationSuite,
  queryFn: async () => {
    const fee = await readContract(requireWagmiConfig(), {
      chainId: mainnet.id,
      address: GAUGE_LISTER,
      abi: gaugeListerAbi,
      functionName: 'FEE',
    })
    return fromWei(fee, CRVUSD.decimals)
  },
})
