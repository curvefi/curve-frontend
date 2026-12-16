import { group } from 'vest'
import { getMarket, hasZapV0, hasZapV2 } from '@/llamalend/llama.utils'
import { validateRange } from '@/llamalend/queries/validation/borrow-fields.validation'
import { leverageAllowedValidationSuite } from '@/llamalend/queries/validation/leverage.validation'
import type { IChainId } from '@curvefi/api/lib/interfaces'
import type { MarketQuery } from '@evm-ui/queries/query-types'
import type { Decimal } from '@primitives/decimal.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { type FieldsOf } from '@ui/lib/validation/types'

type MaxCollateralLeverageQuery = MarketQuery<IChainId> & { range: number }
type MaxCollateralLeverageParams = FieldsOf<MaxCollateralLeverageQuery>

export const { useQuery: useMaxCollateralLeverage } = queryFactory({
  queryKey: ({ chainId, marketId, range }: MaxCollateralLeverageParams) =>
    ({ name: 'maxLeverage', chainId, marketId, range }) as const,
  queryFn: async ({ marketId, range }: MaxCollateralLeverageQuery): Promise<Decimal> => {
    const market = getMarket(marketId)
    if (hasZapV2(market)) return (await market.leverageZapV2.maxLeverage(range)) as Decimal
    if (hasZapV0(market)) return (await market.leverage.maxLeverage(range)) as Decimal
    return '0'
  },
  category: 'llamalend.market',
  validationSuite: createValidationSuite(({ chainId, marketId, range }: MaxCollateralLeverageParams) => {
    leverageAllowedValidationSuite.run({ chainId, marketId })
    group('rangeValidationGroup', () => validateRange(range))
  }),
})
