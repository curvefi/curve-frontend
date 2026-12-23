import { test } from 'vest'
import { ContractFunctionRevertedError, getAddress } from 'viem'
import { mainnet } from 'viem/chains'
import { abi as gaugeListerAbi } from '@/dao/abis/CurveGaugeLister'
import { abi as controllerAbi } from '@/dao/abis/GaugeControllerAdmin'
import { abi as gaugeValidatorAbi } from '@/dao/abis/GaugeValidator'
import { abi as gaugeAbi } from '@/dao/abis/LiquidityGauge'
import { requireWagmiConfig } from '@evm-ui/features/connect-wallet/lib/wagmi/wagmi-config'
import { addressValidationFn } from '@evm-ui/queries/validation/basic-validation'
import { GAUGE_CONTROLLER_ADMIN, GAUGE_LISTER, GAUGE_VALIDATOR } from '@evm-ui/utils'
import type { Address } from '@primitives/address.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { FieldsOf } from '@ui/lib/validation/types'
import { multicall } from '@wagmi/core'

type ListingQuery = { gaugeAddress: Address }
type ListingParams = FieldsOf<ListingQuery>

export const { useQuery: useGaugeListingEligibility, invalidate: invalidateGaugeListing } = queryFactory({
  queryKey: ({ gaugeAddress }: ListingParams) =>
    ({ name: 'gauge-listing', version: 4, gaugeAddress: gaugeAddress?.toLowerCase() }) as const,
  validationSuite: createValidationSuite(({ gaugeAddress }: ListingParams) => {
    test('gaugeAddress', () => addressValidationFn(gaugeAddress))
  }),
  category: 'dao.gaugeListing',
  queryFn: async ({ gaugeAddress }: ListingQuery) => {
    const gauge = { address: getAddress(gaugeAddress), abi: gaugeAbi }

    // Determining gauge listing eligibility is a combination of all these function calls, so might as well fetch them with a single multicall.
    const [paused, membership, valid, killed] = await multicall(requireWagmiConfig(), {
      chainId: mainnet.id,
      contracts: [
        { address: GAUGE_LISTER, abi: gaugeListerAbi, functionName: 'paused' },
        { address: GAUGE_CONTROLLER_ADMIN, abi: controllerAbi, functionName: 'gauge_types', args: [gauge.address] },
        { address: GAUGE_VALIDATOR, abi: gaugeValidatorAbi, functionName: 'validateGauge', args: [gauge.address] },
        { ...gauge, functionName: 'is_killed' },
      ],
    })

    // gauge_types returns 0 for a listed type-0 gauge and reverts without data for an unlisted gauge.
    if (membership.status === 'failure') {
      const { cause } = membership.error
      if (!(cause instanceof ContractFunctionRevertedError && cause.raw === '0x')) throw membership.error
    }
    if (paused.error) throw paused.error

    return {
      paused: paused.result,
      isListed: membership.status === 'success',
      isValid: valid.result === true && killed.result === false,
    }
  },
})
