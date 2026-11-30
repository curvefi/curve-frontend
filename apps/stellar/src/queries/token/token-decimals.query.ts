import { readContract } from '@/stellar/features/connect-wallet/stellar-wallet-kit/contract'
import type { TokenQuery, TokenParams } from '@/stellar/queries/query-types'
import { tokenValidationSuite } from '@/stellar/queries/validation/pool.validation'
import { queryFactory } from '@ui/features/queries/factory'

export const {
  useQuery: useTokenDecimals,
  getQueryOptions: getTokenDecimalsQueryOptions,
  fetchQuery: fetchTokenDecimals,
} = queryFactory({
  queryKey: ({ network, token }: TokenParams) => ({ name: 'decimals', network, token }) as const,
  queryFn: ({ network, token }: TokenQuery) => readContract<number>({ network, contractId: token, method: 'decimals' }),
  category: 'dex.poolParams',
  validationSuite: tokenValidationSuite,
})
