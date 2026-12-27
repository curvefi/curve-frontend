import { getRefuelDonationEvents } from '@curvefi/prices-api/refuel'
import type { ChainNameQuery } from '@evm-ui/queries/query-types'
import type { Address } from '@primitives/address.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { DEFAULT_PAGE_START_INDEX } from '@ui/features/tables/data-table.utils'
import { contractValidationGroup } from '@ui/lib/validation/contract-validation'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { type FieldsOf } from '@ui/lib/validation/types'

export const RECENT_REFUELS_PAGE_SIZE = 10

type RecentRefuelsQuery = ChainNameQuery & { poolAddress: Address; page?: number; pageSize?: number }

type RecentRefuelsParams = FieldsOf<RecentRefuelsQuery>

export const { useQuery: useRecentRefuels } = queryFactory({
  queryKey: ({ blockchainId, poolAddress, page, pageSize }: RecentRefuelsParams) =>
    ({ name: 'getRefuelDonationEvents', blockchainId, poolAddress, page, pageSize }) as const,
  queryFn: async (
    {
      blockchainId,
      poolAddress,
      page = DEFAULT_PAGE_START_INDEX,
      pageSize = RECENT_REFUELS_PAGE_SIZE,
    }: RecentRefuelsQuery,
    options,
  ) => getRefuelDonationEvents({ blockchainId, poolAddress, page, pageSize }, options),
  validationSuite: createValidationSuite(({ blockchainId, poolAddress }: RecentRefuelsParams) => {
    contractValidationGroup({ blockchainId, contractAddress: poolAddress })
  }),
  category: 'analytics.chart',
  keepPreviousData: true,
})
