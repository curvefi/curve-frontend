import { getMarketEndpoint } from '@/llamalend/llama.utils'
import { getMarketBorrowers, getVaultDepositors, type PaginatedOptions } from '@curvefi/prices-api/llamalend'
import type { ContractQuery } from '@evm-ui/queries/query-types'
import { MarketType } from '@evm-ui/types/market'
import { queryFactory } from '@ui/features/queries/factory'
import { contractValidationSuite } from '@ui/lib/validation/contract-validation'
import type { FieldsOf } from '@ui/lib/validation/types'

type MarketParticipantsQuery = ContractQuery & Required<Pick<PaginatedOptions, 'page' | 'perPage'>>
type MarketParticipantsParams = FieldsOf<MarketParticipantsQuery>
type MarketBorrowersQuery = MarketParticipantsQuery & { marketType: MarketType }

export const { useQuery: useMarketBorrowers } = queryFactory({
  queryKey: ({ blockchainId, contractAddress, page, perPage, marketType }: FieldsOf<MarketBorrowersQuery>) =>
    ({ name: 'getMarketBorrowers', blockchainId, contractAddress, page, perPage, marketType, version: 2 }) as const,
  queryFn: ({ blockchainId, contractAddress, marketType, page, perPage }: MarketBorrowersQuery, options) =>
    getMarketBorrowers(blockchainId, contractAddress, {
      signal: options.signal,
      endpoint: getMarketEndpoint(marketType),
      page,
      perPage,
    }),

  category: 'llamalend.market',
  validationSuite: contractValidationSuite,
})

export const { useQuery: useMarketSuppliers } = queryFactory({
  queryKey: ({ blockchainId, contractAddress, page, perPage }: MarketParticipantsParams) =>
    ({ name: 'getVaultDepositors', blockchainId, contractAddress, page, perPage }) as const,
  queryFn: ({ blockchainId, contractAddress, page, perPage }: MarketParticipantsQuery, options) =>
    getVaultDepositors(blockchainId, contractAddress, { signal: options.signal, page, perPage }),
  category: 'llamalend.market',
  validationSuite: contractValidationSuite,
})
