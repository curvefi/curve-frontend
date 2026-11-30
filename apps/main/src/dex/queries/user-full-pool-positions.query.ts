import { paginate } from '@curvefi/prices-api/paginate'
import { getUserPoolPositions, MAX_USER_POOL_PAGE_SIZE } from '@curvefi/prices-api/pools'
import { userPoolApiValidationSuite } from '@evm-ui/queries/validation/contract-validation'
import { queryFactory } from '@ui/features/queries/factory'
import type { QueryData } from '@ui/features/queries/util'
import { decimalDiv, decimalSum } from '@ui/lib/decimal'
import type { FieldsOf } from '@ui/lib/validation/types'

type UserChainQuery = Pick<Parameters<typeof getUserPoolPositions>[0], 'chainId' | 'userAddress'>
type UserChainParams = FieldsOf<UserChainQuery>

export const {
  useQuery: useUserFullPoolPositions,
  reset: resetUserFullPoolPositions,
  invalidate: invalidateUserFullPoolPositions,
} = queryFactory({
  queryKey: ({ chainId, userAddress }: UserChainParams) =>
    ({ name: 'getUserPoolFullPositions', version: 2, chainId, userAddress }) as const,
  queryFn: async ({ chainId, userAddress }: UserChainQuery) => {
    const positions = await paginate(
      async (page, pagination) => (await getUserPoolPositions({ chainId, userAddress, page, pagination })).positions,
      { page: 1, offset: MAX_USER_POOL_PAGE_SIZE },
    )

    return positions.map(position => ({
      ...position,
      totalBalance: decimalDiv(decimalSum(position.lpBalance, position.gaugeBalance), '1e18'),
    }))
  },
  validationSuite: userPoolApiValidationSuite,
  category: 'dex.user',
})

export type UserFullPoolPositions = QueryData<typeof useUserFullPoolPositions>
export type UserFullPoolPosition = UserFullPoolPositions[number]
