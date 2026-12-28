import { test } from 'vest'
import { requireWagmiConfig } from '@evm-ui/features/connect-wallet/lib/wagmi/wagmi-config'
import type { ChainQuery } from '@evm-ui/queries/query-types'
import { evmAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import type { Address } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { chainValidationGroup } from '@ui/lib/validation/chain-validation'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { FieldsOf } from '@ui/lib/validation/types'
import { readContract } from '@wagmi/core'
import { ORACLE_METHOD_PATTERN } from './create-pool.validation'

type OracleRateQuery = ChainQuery & { oracleAddress: Address; oracleMethod: string }
type OracleRateParams = FieldsOf<OracleRateQuery>

export const { useQuery: useOracleRate, getQueryOptions: getOracleRateQueryOptions } = queryFactory({
  queryKey: ({ chainId, oracleAddress, oracleMethod }: OracleRateParams) =>
    ({ name: 'oracleRate', chainId, oracleAddress, oracleMethod }) as const,
  queryFn: async ({ chainId, oracleAddress, oracleMethod }: OracleRateQuery) => {
    const functionName = oracleMethod.replace(/\(\)$/, '')
    const rate = await readContract(requireWagmiConfig(), {
      chainId,
      address: oracleAddress,
      abi: [
        { name: functionName, type: 'function', stateMutability: 'view', inputs: [], outputs: [{ type: 'uint256' }] },
      ],
      functionName,
    })
    // Keep the raw contract rate as a serializable decimal; scaling belongs to the consuming token configuration.
    return rate.toString() as Decimal
  },
  validationSuite: createValidationSuite((params: OracleRateParams) => {
    chainValidationGroup(params)
    evmAddressValidationGroup({ evmAddress: params.oracleAddress, fieldName: 'oracleAddress' })
    test('oracleAddress', 'Enter a non-zero oracle address', () => {
      enforce(params.oracleAddress).isNotZeroAddress()
    })
    test('oracleMethod', 'Enter a no-argument function signature', () => {
      enforce(params.oracleMethod).matches(ORACLE_METHOD_PATTERN)
    })
  }),
  category: 'dex.createPool',
})
