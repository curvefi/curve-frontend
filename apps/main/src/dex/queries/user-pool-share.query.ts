import { requireLib } from '@evm-ui/features/connect-wallet'
import { hydratedQueryFactory } from '@evm-ui/hooks/useHydratedQuery'
import type { UserPoolParams, UserPoolQuery } from '@evm-ui/queries/query-types'
import { userPoolValidationSuite } from '@evm-ui/queries/validation/user-pool-validation'
import type { Decimal } from '@primitives/decimal.utils'
import { maybes } from '@primitives/objects.utils'
import { decimalPercent, decimalSum } from '@ui/lib/decimal'

type UserPoolShare = {
  lpUser: Decimal
  lpTotal: Decimal
  lpShare: Decimal
  gaugeUser?: Decimal
  gaugeTotal?: Decimal
  gaugeShare?: Decimal
}

export const { useQuery: useUserPoolShareQuery, invalidate: invalidateUserPoolShareQuery } = hydratedQueryFactory({
  queryKey: ({ chainId, poolAddress, userAddress }: UserPoolParams) =>
    ({ name: 'userShare', chainId, poolAddress, userAddress }) as const,
  category: 'dex.user',
  queryFn: async ({ poolAddress, userAddress }: UserPoolQuery) =>
    (await requireLib('curveApi').getPool(poolAddress).userShare(userAddress)) as UserPoolShare,
  validationSuite: userPoolValidationSuite,
})

export const getProjectedGaugeShare = ({ gaugeUser, gaugeTotal }: UserPoolShare, change: Decimal | undefined) =>
  maybes([gaugeUser, gaugeTotal, change], (user, total, amount) =>
    decimalPercent(decimalSum(user, amount), decimalSum(total, amount)),
  )
