import { queryFactory } from '@ui/features/queries/factory'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'
import { getCurveFees, getCurveVolumeAllTime, getDexLpFees } from './defillama'

export const { useQuery: useCurveFees } = queryFactory({
  category: 'analytics.external',
  queryKey: () => ({ name: 'curve-fees' }) as const,
  queryFn: getCurveFees,
  validationSuite: EmptyValidationSuite,
})

export const { useQuery: useDexLpFees } = queryFactory({
  category: 'analytics.external',
  queryKey: () => ({ name: 'dex-lp-fees' }) as const,
  queryFn: getDexLpFees,
  validationSuite: EmptyValidationSuite,
})

export const { useQuery: useCurveVolumeAllTime } = queryFactory({
  category: 'analytics.external',
  queryKey: () => ({ name: 'curve-volume-all-time' }) as const,
  queryFn: getCurveVolumeAllTime,
  validationSuite: EmptyValidationSuite,
})
