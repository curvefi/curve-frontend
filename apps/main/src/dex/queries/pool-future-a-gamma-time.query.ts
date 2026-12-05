import { useReadContract } from 'wagmi'
import type { PoolParams } from '@evm-ui/queries/query-types'
import { poolValidationSuite } from '@evm-ui/queries/validation/pool-validation'
import { isEmpty } from '@primitives/objects.utils'
import { QUERY_CATEGORIES } from '@ui/features/queries/query-categories'
import { queryClient } from '@ui/features/queries/query-client'
import { fromWei } from '@ui/lib/decimal'
import { validate } from '@ui/lib/validation/lib'
import { readContractQueryKey } from '@wagmi/core/query'

const getReadParams = ({ chainId, poolAddress }: PoolParams) =>
  ({
    chainId: chainId ?? undefined,
    address: poolAddress ?? undefined,
    abi: [
      {
        type: 'function',
        name: 'future_A_gamma_time',
        stateMutability: 'view',
        inputs: [],
        outputs: [{ type: 'uint256' }],
      },
    ],
    functionName: 'future_A_gamma_time',
  }) as const

/** Curve's public API doesn't expose future_A_gamma_time, so we read it directly with wagmi. */
export const usePoolFutureAGammaTime = (params: PoolParams, enabled = true) =>
  useReadContract({
    ...getReadParams(params),
    query: {
      ...QUERY_CATEGORIES['dex.pool'],
      enabled: enabled && isEmpty(validate(poolValidationSuite, params)),
      select: value => fromWei(value, 0), // Timestamp is in whole seconds, so no decimal scaling.
    },
  })

export const invalidatePoolFutureAGammaTime = (params: PoolParams) =>
  queryClient.invalidateQueries({ queryKey: readContractQueryKey(getReadParams(params)), exact: true })
