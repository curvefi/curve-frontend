import { getMarketCollateralEvents, type GetMarketCollateralEventsParams } from '@curvefi/prices-api/lending'
import { queryFactory } from '@ui/features/queries/factory'
import { contractValidationGroup } from '@ui/lib/validation/contract-validation'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { FieldsOf } from '@ui/lib/validation/types'

type MarketCollateralEventsParams = FieldsOf<GetMarketCollateralEventsParams>

export const { useQuery: useMarketCollateralEvents } = queryFactory({
  queryKey: ({ endpoint, blockchainId, controller, page, perPage }: MarketCollateralEventsParams) =>
    ({ name: 'market-collateral-events', endpoint, blockchainId, controller, page, perPage }) as const,
  queryFn: (params: GetMarketCollateralEventsParams) => getMarketCollateralEvents(params),
  category: 'llamalend.market',
  validationSuite: createValidationSuite(({ blockchainId, controller }: MarketCollateralEventsParams) =>
    contractValidationGroup({ blockchainId, contractAddress: controller }),
  ),
})
