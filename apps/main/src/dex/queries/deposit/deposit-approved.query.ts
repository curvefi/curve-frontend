import { userDepositParamsValidationSuite } from '@/dex/features/deposit/deposit.validation'
import type { DepositQuery, UserDepositParams } from '@/dex/features/deposit/types'
import { requireLib } from '@evm-ui/features/connect-wallet'
import { hydratedQueryFactory } from '@evm-ui/hooks/useHydratedQuery'
import { depositAction } from '@ui/features/pool-forms/pool-form.utils'

export const { useQuery: useDepositIsApproved, fetchQuery: fetchDepositIsApproved } = hydratedQueryFactory({
  queryKey: ({ chainId, poolAddress, userAddress, stake, isWrapped, amounts }: UserDepositParams) =>
    ({ name: 'depositIsApproved', chainId, poolAddress, userAddress, stake, isWrapped, amounts }) as const,
  queryFn: async (params: DepositQuery) =>
    await requireLib('curveApi').getPool(params.poolAddress)[`${depositAction(params)}IsApproved`](params.amounts),
  category: 'dex.pool',
  validationSuite: userDepositParamsValidationSuite,
})
