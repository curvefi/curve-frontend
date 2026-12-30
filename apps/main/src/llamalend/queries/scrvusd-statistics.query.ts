import { Contract } from 'ethers'
import { getStatistics, type Statistics } from '@curvefi/prices-api/savings'
import { useWallet } from '@evm-ui/features/connect-wallet'
import { SCRVUSD_VAULT_ADDRESS, weiToEther } from '@evm-ui/utils'
import { Chain } from '@primitives/network.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { aprToApy } from '@ui/lib/rates.utils'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

const YEAR = 86400 * 365.25 * 100
const UNLOCK_MULTIPLIER = 1e-12 * YEAR
const VAULT_ABI = [
  {
    stateMutability: 'view',
    type: 'function',
    name: 'profitUnlockingRate',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    stateMutability: 'view',
    type: 'function',
    name: 'totalSupply',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
  },
]

export const {
  useQuery: useScrvUsdStatistics,
  getQueryOptions: getScrvUsdStatisticsOptions,
  reset: resetScrvUsdStatistics,
} = queryFactory({
  queryKey: () => ({ name: 'scrvUsdStatistics' }) as const,
  /**
   * Fetches the savings yield data from the Curve API.
   * If a provider is provided, the data is fetched from the vault contract directly.
   * That provides more accurate data and works even if our servers are down.
   */
  queryFn: async (_, { signal }): Promise<Omit<Statistics, 'lastUpdated' | 'lastUpdatedBlock'>> => {
    const { provider } = useWallet.getState()

    // scrvUSD vault only available on Ethereum
    if (provider && (await provider.getNetwork()).chainId === BigInt(Chain.Ethereum)) {
      const vault = new Contract(SCRVUSD_VAULT_ADDRESS, VAULT_ABI, provider)
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- Existing violation before enabling this rule.
      const [profitUnlockingRate, supply] = await Promise.all([vault.profitUnlockingRate(), vault.totalSupply()])

      const profitUnlockingRateNum = Number(profitUnlockingRate)
      const supplyNum = Number(supply)
      const apr = supplyNum > 0 ? (profitUnlockingRateNum * UNLOCK_MULTIPLIER) / supplyNum : 0
      return { apyProjected: aprToApy(apr, 'savings.supply'), supply: weiToEther(supplyNum) }
    }

    return getStatistics({ signal })
  },
  validationSuite: EmptyValidationSuite,
  category: 'savings.stats',
})
