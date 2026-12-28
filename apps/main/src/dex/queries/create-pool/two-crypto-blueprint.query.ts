import { requireLib } from '@evm-ui/features/connect-wallet'
import { hydratedQueryFactory } from '@evm-ui/hooks/useHydratedQuery'
import type { ChainParams } from '@evm-ui/queries/query-types'
import { curveApiWithWalletValidationSuite } from '@evm-ui/queries/validation/curve-api-validation'

export const { useQuery: useTwoCryptoV31Blueprint, getQueryData: getTwoCryptoV31Blueprint } = hydratedQueryFactory({
  queryKey: ({ chainId }: ChainParams) => ({ name: 'twoCryptoV31Blueprint', chainId }) as const,
  queryFn: async (): Promise<boolean> => await requireLib('curveApi').hasTwoCryptoV31Blueprint(),
  validationSuite: curveApiWithWalletValidationSuite,
  category: 'dex.network',
})
