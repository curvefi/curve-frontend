import { getUserGaugeVotes } from '@curvefi/prices-api/gauge'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

export const { useQuery: useUserGaugeVoteQuery, invalidate: invalidateUserGaugeVoteQuery } = queryFactory({
  queryKey: ({ userAddress }: { userAddress: string }) => ({ name: 'user-gauge-votes', userAddress }) as const,
  queryFn: async ({ userAddress }: { userAddress: string }, options) => await getUserGaugeVotes(userAddress, options),
  category: 'dao.user',
  validationSuite: EmptyValidationSuite,
})
