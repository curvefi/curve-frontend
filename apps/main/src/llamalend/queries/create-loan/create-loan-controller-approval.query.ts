import type { UserMarketQuery } from '@evm-ui/queries/query-types'
import { userMarketValidationSuite } from '@evm-ui/queries/validation/user-market-validation'
import { queryFactory } from '@ui/features/queries/factory'
import type { FieldsOf } from '@ui/lib/validation/types'
import { getCreateLoanImplementation } from './create-loan-query.helpers'

type LeverageEnabledParams = FieldsOf<UserMarketQuery & { leverageEnabled: boolean }>
type LeverageEnabledQuery = UserMarketQuery & { leverageEnabled: boolean }

export const { useQuery: useCreateLoanControllerApproval, fetchQuery: fetchCreateLoanControllerApproval } =
  queryFactory({
    queryKey: ({ chainId, marketId, userAddress, leverageEnabled = false }: LeverageEnabledParams) =>
      ({ name: 'createLoanIsControllerApproved', chainId, marketId, userAddress, leverageEnabled }) as const,
    queryFn: async ({ marketId, userAddress, leverageEnabled }: LeverageEnabledQuery) => {
      const [type, impl] = getCreateLoanImplementation(marketId, leverageEnabled)
      return type !== 'zapV2' || (await impl.isControllerApproved(userAddress))
    },
    category: 'llamalend.user',
    validationSuite: userMarketValidationSuite,
  })
