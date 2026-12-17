import { readContract, StellarContractError } from '@/stellar/features/connect-wallet/stellar-wallet-kit/contract'
import {
  type BalanceParams,
  type BalanceQuery,
  balanceValidationSuite,
} from '@/stellar/queries/validation/pool.validation'
import { queryFactory } from '@ui/features/queries/factory'
import { fromWei } from '@ui/lib/decimal'

/** To avoid an extra RPC call, we assume code 13 means a missing trustline even for custom tokens. */
const ASSET_TRUSTLINE_MISSING = 13
const TRUSTLINE_MISSING_ERROR = 'trustline entry is missing for account'

export const {
  useQuery: useTokenBalance,
  getQueryOptions: getTokenBalanceQueryOptions,
  fetchQuery: fetchTokenBalance,
  invalidate: invalidateTokenBalance,
} = queryFactory({
  queryKey: ({ network, token, account, decimals }: BalanceParams) =>
    ({ name: 'balance', network, token, account, decimals }) as const,
  queryFn: async ({ network, token, account, decimals }: BalanceQuery) =>
    fromWei(
      await readContract<bigint>(network, token, 'balance', [account]).catch(error => {
        if (
          (error as StellarContractError).code === ASSET_TRUSTLINE_MISSING ||
          (error as Error).message.includes(TRUSTLINE_MISSING_ERROR)
        )
          return 0n // Stellar asset contracts throw instead of returning zero when the account has no trustline.
        throw error
      }),
      decimals,
    ),
  category: 'global.tokenBalance',
  validationSuite: balanceValidationSuite,
})
