import { sortBy } from 'lodash'
import { getWeightHistory } from '@curvefi/prices-api/gauge'
import { evmAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import type { Address } from '@primitives/address.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { type FieldsOf } from '@ui/lib/validation/types'

export type { WeightHistory as GaugeWeightHistoryData } from '@curvefi/prices-api/gauge'

type Query = { gaugeAddress: Address }
type QueryParams = FieldsOf<Query>

export const { useQuery: useGaugeWeightHistoryQuery } = queryFactory({
  queryKey: ({ gaugeAddress }: QueryParams) =>
    ({ name: 'gauge-getWeightHistory', gaugeAddress: gaugeAddress?.toLowerCase() }) as const,
  queryFn: async ({ gaugeAddress }: Query, options) =>
    sortBy(await getWeightHistory(gaugeAddress, options), 'timestamp'),
  category: 'dao.gauges',
  validationSuite: createValidationSuite(({ gaugeAddress }: QueryParams) => {
    evmAddressValidationGroup({ evmAddress: gaugeAddress })
  }),
})
