import { type Address, erc20Abi } from 'viem'
import { requireWagmiConfig } from '@evm-ui/features/connect-wallet/lib/wagmi/wagmi-config'
import type { ChainQuery } from '@evm-ui/queries/query-types'
import { tokenValidationGroup } from '@evm-ui/queries/validation/token-validation'
import { queryFactory } from '@ui/features/queries/factory'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { FieldsOf } from '@ui/lib/validation/types'
import { readContract } from '@wagmi/core'

type TokenDecimalsQuery = ChainQuery & { tokenAddress: Address }

/** Fetch ERC-20 token decimals for a token on a specific chain. */
export const {
  useQuery: useTokenDecimals,
  fetchQuery: fetchTokenDecimals,
  getQueryOptions: fetchTokenDecimalsOptions,
} = queryFactory({
  queryKey: ({ chainId, tokenAddress }: FieldsOf<TokenDecimalsQuery>) =>
    ({ name: 'tokenDecimals', chainId, tokenAddress }) as const,
  queryFn: ({ chainId, tokenAddress }: TokenDecimalsQuery) =>
    readContract(requireWagmiConfig(), { chainId, address: tokenAddress, abi: erc20Abi, functionName: 'decimals' }),
  validationSuite: createValidationSuite(tokenValidationGroup),
  category: 'global.tokenDecimals',
})
