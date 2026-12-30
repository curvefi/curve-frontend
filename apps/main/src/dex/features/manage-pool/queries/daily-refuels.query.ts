import { getRefuelDailyDonations } from '@curvefi/prices-api/refuel'
import type { ChainNameQuery } from '@evm-ui/queries/query-types'
import type { Address } from '@primitives/address.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { contractValidationGroup } from '@ui/lib/validation/contract-validation'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { type FieldsOf } from '@ui/lib/validation/types'

type RefuelDailyDonationsQuery = ChainNameQuery & { poolAddress: Address; start?: number; end?: number }

type RefuelDailyDonationsParams = FieldsOf<RefuelDailyDonationsQuery>

export const { useQuery: useRefuelDailyRefuels } = queryFactory({
  queryKey: ({ blockchainId, poolAddress, start, end }: RefuelDailyDonationsParams) =>
    ({ name: 'getRefuelDailyDonations', blockchainId, poolAddress, start, end }) as const,
  queryFn: async ({ blockchainId, poolAddress, start, end }: RefuelDailyDonationsQuery, options) =>
    getRefuelDailyDonations({ blockchainId, poolAddress, start, end }, options),
  validationSuite: createValidationSuite(({ blockchainId, poolAddress }: RefuelDailyDonationsParams) => {
    contractValidationGroup({ blockchainId, contractAddress: poolAddress })
  }),
  category: 'analytics.chart',
})
