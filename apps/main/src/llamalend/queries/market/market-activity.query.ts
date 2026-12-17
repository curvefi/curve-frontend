import { test } from 'vest'
import { getMarketActivity, type GetMarketActivityParams } from '@curvefi/prices-api/lending'
import { queryFactory } from '@ui/features/queries/factory'
import { contractValidationGroup } from '@ui/lib/validation/contract-validation'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { FieldsOf } from '@ui/lib/validation/types'

type MarketActivityParams = FieldsOf<GetMarketActivityParams>

export const { useQuery: useMarketActivityQuery } = queryFactory({
  queryKey: ({ endpoint, blockchainId, controller, page, perPage }: MarketActivityParams) =>
    ({ name: 'market-activity', endpoint, blockchainId, controller, page, perPage }) as const,
  queryFn: getMarketActivity,
  category: 'llamalend.market',
  validationSuite: createValidationSuite(({ blockchainId, controller, endpoint }: MarketActivityParams) => {
    contractValidationGroup({ blockchainId, contractAddress: controller })
    test('endpoint', 'Invalid endpoint', () => {
      enforce(endpoint).isNotEmpty().inside(['crvusd', 'lending'])
    })
  }),
})
