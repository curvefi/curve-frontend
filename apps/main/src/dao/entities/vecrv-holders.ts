import { getLockers, type Locker } from '@curvefi/prices-api/dao'
import { fromWei } from '@evm-ui/utils'
import type { Decimal } from '@primitives/decimal.utils'
import { DEFAULT_DECIMALS } from '@primitives/objects.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { decimal } from '@ui/lib/decimal'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

export type VeCrvHolder = Omit<Locker, 'locked' | 'weight' | 'weightRatio'> & {
  locked: Decimal
  weight: Decimal
  weightRatio: Decimal
}

export const { useQuery: useVeCrvHoldersQuery } = queryFactory({
  queryKey: () => ({ name: 'vecrv-holders' }) as const,
  queryFn: async (_, options) =>
    (await getLockers(options)).map(({ locked, weight, weightRatio, ...holder }): VeCrvHolder => ({
      ...holder,
      locked: fromWei(locked.toString(), DEFAULT_DECIMALS),
      weight: fromWei(weight.toString(), DEFAULT_DECIMALS),
      weightRatio: decimal(weightRatio)!,
    })),
  category: 'dao.stats',
  validationSuite: EmptyValidationSuite,
})
