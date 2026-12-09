import {
  BaseError,
  ContractFunctionRevertedError,
  ContractFunctionZeroDataError,
  erc4626Abi,
  getAddress,
  zeroAddress,
} from 'viem'
import { getWagmiConfig } from '@evm-ui/features/connect-wallet/lib/wagmi/wagmi-config'
import type { TokenParams, TokenQuery } from '@evm-ui/queries/query-types'
import { tokenValidationGroup } from '@evm-ui/queries/validation/token-validation'
import { assert } from '@primitives/objects.utils'
import { queryFactory } from '@ui/features/queries/factory'
import { createValidationSuite } from '@ui/lib/validation/lib'
import { readContract } from '@wagmi/core'

/** Probe asset(), matching the existing create-pool ERC-4626 detection without masking RPC failures. */
export const {
  useQuery: useTokenErc4626,
  fetchQuery: fetchTokenErc4626,
  getQueryOptions: getTokenErc4626QueryOptions,
} = queryFactory({
  queryKey: ({ chainId, tokenAddress }: TokenParams) => ({ name: 'tokenErc4626', chainId, tokenAddress }) as const,
  queryFn: async ({ chainId, tokenAddress }: TokenQuery) => {
    const config = assert(getWagmiConfig(), 'Wagmi config is unavailable')
    try {
      const assetAddress = await readContract(config, {
        chainId,
        address: getAddress(tokenAddress),
        abi: erc4626Abi,
        functionName: 'asset',
      })
      return { isErc4626: assetAddress !== zeroAddress, assetAddress }
    } catch (error) {
      if (
        error instanceof BaseError &&
        error.walk(
          cause => cause instanceof ContractFunctionRevertedError || cause instanceof ContractFunctionZeroDataError,
        )
      )
        return { isErc4626: false, assetAddress: undefined }
      throw error
    }
  },
  validationSuite: createValidationSuite(tokenValidationGroup),
  category: 'dex.poolParams',
})
