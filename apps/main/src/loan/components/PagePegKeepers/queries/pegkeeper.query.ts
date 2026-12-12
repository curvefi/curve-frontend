import { requireWagmiConfig } from '@evm-ui/features/connect-wallet/lib/wagmi/wagmi-config'
import { evmAddressValidationGroup } from '@evm-ui/queries/validation/evm-address-validation'
import { poolValidationGroup } from '@evm-ui/queries/validation/pool-validation'
import type { Address } from '@primitives/address.utils'
import { Chain } from '@primitives/network.utils'
import { DEFAULT_DECIMALS, mapRecord } from '@primitives/objects.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { fromWei } from '@ui/lib/decimal'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { FieldsOf } from '@ui/lib/validation/types'
import { multicall } from '@wagmi/core'
import { abi as pegkeeperAbi } from '../abi/pegkeeper'
import { abi as pegkeeperDebtCeilingAbi } from '../abi/pegkeeperDebtCeiling'
import { abi as priceOracleAbi, abiFallback as priceOracleFallbackAbi } from '../abi/priceOracle'
import { PEG_KEEPER_DEBT_CEILINGS_CONTRACT_ADDRESS } from '../constants'

type PegkeeperQuery = { pegkeeperAddress: Address; poolAddress: Address }

export const { useQuery: usePegkeeperData } = queryFactory({
  queryKey: ({ pegkeeperAddress, poolAddress }: FieldsOf<PegkeeperQuery>) =>
    ({ name: 'pegkeeperData', version: 2, chainId: Chain.Ethereum, pegkeeperAddress, poolAddress }) as const,
  queryFn: async ({ pegkeeperAddress, poolAddress }: PegkeeperQuery) => {
    const [debt, debtCeiling, priceOracle, priceOracleFallback, estimatedProfit] = await multicall(
      requireWagmiConfig(),
      {
        chainId: Chain.Ethereum,
        // Some pools only support one oracle signature. Resolve the fallback before checking the required reads.
        allowFailure: true,
        contracts: [
          { address: pegkeeperAddress, abi: pegkeeperAbi, functionName: 'debt' },
          {
            address: PEG_KEEPER_DEBT_CEILINGS_CONTRACT_ADDRESS,
            abi: pegkeeperDebtCeilingAbi,
            functionName: 'debt_ceiling',
            args: [pegkeeperAddress],
          },
          { address: poolAddress, abi: priceOracleAbi, functionName: 'price_oracle' },
          { address: poolAddress, abi: priceOracleFallbackAbi, functionName: 'price_oracle', args: [0n] },
          { address: pegkeeperAddress, abi: pegkeeperAbi, functionName: 'estimate_caller_profit' },
        ],
      },
    )

    // Keep the primary oracle error if both signatures fail.
    const rate =
      priceOracle.status === 'failure' && priceOracleFallback.status === 'success' ? priceOracleFallback : priceOracle

    // Fail the query if any of the contract reads fail
    return mapRecord({ debt, debtCeiling, rate, estimatedProfit }, (_, read) => {
      if (read.status === 'failure') throw read.error
      return fromWei(read.result, DEFAULT_DECIMALS)
    })
  },
  validationSuite: createValidationSuite(({ pegkeeperAddress, poolAddress }: FieldsOf<PegkeeperQuery>) => {
    poolValidationGroup({ chainId: Chain.Ethereum, poolAddress })
    evmAddressValidationGroup({ evmAddress: pegkeeperAddress, fieldName: 'pegkeeperAddress' })
  }),
  category: 'llamalend.appStats',
})
