import type { StellarContract } from '@/stellar/features/connect-wallet/address'
import { STELLAR_NETWORKS } from '@/stellar/lib/networks'
import { invalidatePoolPrice } from '@/stellar/queries/pool/pool-price.query'
import { invalidatePoolRates } from '@/stellar/queries/pool/pool-rates.query'
import { invalidatePoolReserves } from '@/stellar/queries/pool/pool-reserves.query'
import { invalidatePoolSnapshot } from '@/stellar/queries/pool/pool-snapshot.query'
import { invalidatePoolSupply } from '@/stellar/queries/pool/pool-supply.query'
import type { PoolQuery, UserQuery } from '@/stellar/queries/query-types'
import { invalidateTokenBalance } from '@/stellar/queries/token/token-balance.query'
import { invalidateWithdrawMaxAmount } from '@/stellar/queries/withdraw/withdraw-max-amounts.query'
import { invalidateWithdrawOneCoinQuote } from '@/stellar/queries/withdraw/withdraw-one-coin-quote.query'
import { toArray, zip } from '@primitives/array.utils'
import { LP_TOKEN_DECIMALS } from '@ui/features/pool-forms/pool-form.utils'
import { invalidateLitePoolList } from '@ui/features/pool-list/queries/lite-pool-list.query'

export const invalidatePoolLiquidity = async ({
  network,
  pool,
  account,
  tokens,
  decimals,
}: PoolQuery & UserQuery & { tokens: StellarContract[] | undefined; decimals: (number | undefined)[] }) => {
  const params = { network, pool, decimals }
  await Promise.allSettled([
    Promise.allSettled(
      zip([...toArray(tokens), pool], [...decimals, LP_TOKEN_DECIMALS]).map(([token, decimals]) =>
        invalidateTokenBalance({ ...params, token, account, decimals }),
      ),
    ),
    invalidatePoolReserves(params),
    invalidatePoolSupply(params),
    invalidatePoolSnapshot(params),
    invalidatePoolPrice(params, { partial: true }),
    invalidatePoolRates(params),
    invalidateWithdrawMaxAmount({ network, pool }, { partial: true }),
    invalidateWithdrawOneCoinQuote({ network, pool }, { partial: true }),
    invalidateLitePoolList({ chainId: STELLAR_NETWORKS[network].chainId }),
  ])
}
