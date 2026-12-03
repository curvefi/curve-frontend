import { getVaultEvents, type PaginatedOptions } from '@curvefi/prices-api/llamalend'
import type { ContractQuery } from '@evm-ui/queries/query-types'
import { queryFactory } from '@ui/features/queries/factory'
import { contractValidationSuite } from '@ui/lib/validation/contract-validation'
import type { FieldsOf } from '@ui/lib/validation/types'

type MarketVaultEventsQuery = ContractQuery & Required<Pick<PaginatedOptions, 'page' | 'perPage'>>
type MarketVaultEventsParams = FieldsOf<MarketVaultEventsQuery>

export const { useQuery: useMarketVaultEvents } = queryFactory({
  queryKey: ({ blockchainId, contractAddress, page, perPage }: MarketVaultEventsParams) =>
    ({ name: 'vault-events', blockchainId, contractAddress, page, perPage }) as const,
  queryFn: ({ blockchainId, contractAddress, page, perPage }: MarketVaultEventsQuery) =>
    getVaultEvents(blockchainId, contractAddress, { page, perPage }),
  category: 'llamalend.market',
  validationSuite: contractValidationSuite,
})
