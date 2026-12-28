import type { Address } from 'viem'
import { getCoinField } from '@/dex/pool.utils'
import type { PoolTemplate } from '@curvefi/api/lib/pools'
import { useTokenBalances } from '@evm-ui/hooks/useTokenBalance'
import { useTokenUsdRates } from '@evm-ui/queries/token-usd-rate.query'
import { zip } from '@primitives/array.utils'
import type { Nullish } from '@primitives/objects.utils'
import { constQ } from '@ui/features/queries/util'

export const usePoolTokens = ({
  chainId,
  blockchainId,
  pool,
  userAddress,
  isWrapped,
}: {
  chainId: number
  blockchainId: string
  pool: PoolTemplate | Nullish
  userAddress: Address | undefined
  isWrapped: boolean
}) => {
  const coinField = getCoinField(isWrapped)
  const symbols = pool?.[`${coinField}Coins`]
  const tokenAddresses = (pool && (pool[`${coinField}CoinAddresses`] as Address[])) ?? []
  const balances = useTokenBalances({ chainId, userAddress, tokenAddresses })
  const prices = useTokenUsdRates({ chainId, tokenAddresses })
  return {
    tokenAddresses,
    tokenCount: tokenAddresses.length,
    decimals: pool?.[`${coinField}Decimals`],
    balances,
    maxAmounts: tokenAddresses.map(address => balances[address]),
    tokens:
      symbols &&
      zip(tokenAddresses, symbols).map(([address, symbol]) =>
        constQ({ address, blockchainId, symbol, balance: balances[address], usdRate: prices[address]?.data }),
      ),
  }
}
