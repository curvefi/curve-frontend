import { getSanctionedAddresses } from '@curvefi/prices-api/general'
import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

export const { useQuery: useSanctionedAddresses } = queryFactory({
  queryKey: () => ({ name: 'prices.getSanctionedAddresses' }) as const,
  queryFn: getSanctionedAddresses,
  validationSuite: EmptyValidationSuite,
  category: 'global.sanctionedAddresses',
})
