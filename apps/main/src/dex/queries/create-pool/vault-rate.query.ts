import { test } from 'vest'
import { erc4626Abi, parseUnits } from 'viem'
import { requireWagmiConfig } from '@evm-ui/features/connect-wallet/lib/wagmi/wagmi-config'
import type { ChainQuery } from '@evm-ui/queries/query-types'
import { fetchTokenDecimals } from '@evm-ui/queries/token-decimals.query'
import { tokenIdValidationFn } from '@evm-ui/queries/validation/basic-validation'
import { tokenValidationGroup } from '@evm-ui/queries/validation/token-validation'
import type { Address } from '@primitives/address.utils'
import type { PoolAssetChoice } from '@ui/features/create-pool/types'
import { combineQueriesToObject } from '@ui/features/queries/combine'
import { queryFactory } from '@ui/features/queries/factory'
import { useQueries } from '@ui/features/queries/query-hooks'
import { fromWei } from '@ui/lib/decimal'
import { enforce } from '@ui/lib/validation/enforce-extension'
import { createValidationSuite } from '@ui/lib/validation/lib'
import type { FieldsOf } from '@ui/lib/validation/types'
import { readContract } from '@wagmi/core'
import { getTokenErc4626QueryOptions } from './token-erc4626.query'

type VaultRateQuery = ChainQuery & { tokenAddress: Address; assetAddress: Address; decimals: number }
type VaultRateParams = FieldsOf<VaultRateQuery>

const { getQueryOptions } = queryFactory({
  queryKey: ({ chainId, tokenAddress, assetAddress, decimals }: VaultRateParams) =>
    ({ name: 'vaultRate', chainId, tokenAddress, assetAddress, decimals }) as const,
  queryFn: async ({ chainId, tokenAddress, assetAddress, decimals }: VaultRateQuery) => {
    const [assets, assetDecimals] = await Promise.all([
      readContract(requireWagmiConfig(), {
        address: tokenAddress,
        chainId,
        abi: erc4626Abi,
        functionName: 'convertToAssets',
        args: [parseUnits('1', decimals)],
      }),
      fetchTokenDecimals({ chainId, tokenAddress: assetAddress }),
    ])
    return fromWei(assets, assetDecimals)
  },
  validationSuite: createValidationSuite((params: VaultRateParams) => {
    tokenValidationGroup(params)
    test('assetAddress', () => tokenIdValidationFn(params.assetAddress))
    test('decimals', 'Invalid token decimals', () => {
      enforce(params.decimals).isNumber().gte(0)
      enforce(Number.isInteger(params.decimals)).isTruthy()
    })
  }),
  category: 'dex.createPool',
})

export function useVaultRates(
  chainId: number,
  tokens: { address: Address; decimals?: number; choice?: PoolAssetChoice }[],
  enabled?: boolean,
) {
  const addresses = tokens.map(token => token.address)
  const probes = useQueries({
    queries: addresses.map(tokenAddress => getTokenErc4626QueryOptions({ chainId, tokenAddress }, enabled)),
    combine: results => combineQueriesToObject(results, addresses),
  })

  const vaults = tokens.filter(({ address, choice }) => (choice ? choice === 'vault' : probes[address].data?.isErc4626))
  const shares = vaults.map(token => token.address)
  const rates = useQueries({
    queries: vaults.map(({ address, decimals }) =>
      getQueryOptions(
        { chainId, tokenAddress: address, decimals, assetAddress: probes[address].data?.assetAddress },
        enabled,
      ),
    ),
    combine: results => combineQueriesToObject(results, shares),
  })

  return { probes, rates }
}
