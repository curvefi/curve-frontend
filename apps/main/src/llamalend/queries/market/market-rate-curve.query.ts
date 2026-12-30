import { getRateCurve, type RateCurve } from '@curvefi/prices-api/lending'
import type { ContractQuery } from '@evm-ui/queries/query-types'
import { NoRetryError, queryFactory } from '@ui/features/queries/factory'
import { contractValidationSuite } from '@ui/lib/validation/contract-validation'
import { type FieldsOf } from '@ui/lib/validation/types'

type Query = ContractQuery
type QueryParams = FieldsOf<Query>

export const { useQuery: useRateCurve } = queryFactory({
  queryKey: ({ contractAddress, blockchainId }: QueryParams) =>
    ({ name: 'rateCurve', version: 1, blockchainId, contractAddress }) as const,
  queryFn: ({ blockchainId, contractAddress }: Query, options): Promise<RateCurve> =>
    NoRetryError.catch404(async () => await getRateCurve(blockchainId, contractAddress, options)),
  validationSuite: contractValidationSuite,
  category: 'global.snapshots',
})
