import { useConnection } from 'wagmi'
import type { LlamaNetwork } from '@/llamalend/llamalend.types'
import { useUnstakeMutation } from '@/llamalend/mutations/unstake.mutation'
import {
  type AssetsToSharesParams,
  type AssetsToSharesQuery,
  requireVault,
  type UnstakeCalculatedValues,
  type UnstakeFormValues,
  unstakeFormValidationSuite,
  userSupplyVaultAssetsValidationSuite,
} from '@/llamalend/queries/validation/supply.validation'
import type { IChainId as LlamaChainId } from '@curvefi/llamalend-api/lib/interfaces'
import type { UserMarketParams } from '@evm-ui/queries/query-types'
import type { Decimal } from '@primitives/decimal.utils'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { queryFactory } from '@ui/features/queries/factory'
import { mapQuery } from '@ui/features/queries/util'
import { useMarketContext } from '../../market-context'
import { useVaultUserBalances } from './useVaultUserBalances'

const userDefaultValues = { unstakeAssets: undefined }

const { useQuery: useUnstakeAssetsToShares } = queryFactory({
  queryKey: ({ chainId, marketId, userAddress, assets }: AssetsToSharesParams) =>
    ({ name: 'unstake.assetsToShares', chainId, marketId, userAddress, assets }) as const,
  queryFn: async ({ marketId, assets }: AssetsToSharesQuery) =>
    (await requireVault(marketId).vault.convertToShares(assets)) as Decimal,
  category: 'llamalend.supply',
  validationSuite: userSupplyVaultAssetsValidationSuite,
})

export const useUnstakeForm = <ChainId extends LlamaChainId>({ network }: { network: LlamaNetwork<ChainId> }) => {
  const { marketId, marketQuery, tokens } = useMarketContext<ChainId>()
  const { address: userAddress } = useConnection()
  const { chainId } = network

  const { borrowToken, collateralToken } = tokens

  const inputs = useFormValues<UnstakeFormValues, UserMarketParams<ChainId>>({
    defaultValues: { ...userDefaultValues, isFull: false },
    context: { chainId, marketId, userAddress },
  })
  const userBalances = useVaultUserBalances(inputs.params)
  const maxUnstakeAssets = {
    ...mapQuery(userBalances, d => d.stakedSharesAmount),
    fieldName: 'maxUnstakeAssets' as const,
  }
  const maxUnstakeShares = mapQuery(userBalances, d => d.stakedShares)

  const convertedUnstakeShares = useUnstakeAssetsToShares({ ...inputs.params, assets: inputs.params.unstakeAssets })

  const {
    onSubmit,
    isPending,
    error: unstakeError,
  } = useUnstakeMutation({ marketId, network, onReset: () => inputs.reset(userDefaultValues), userAddress })

  const form = useFormValidation<UnstakeFormValues, UserMarketParams<ChainId>, UnstakeCalculatedValues>({
    inputs,
    validation: unstakeFormValidationSuite,
    computed: { maxUnstakeAssets, unstakeShares: inputs.params.isFull ? maxUnstakeShares : convertedUnstakeShares },
    isSubmitting: isPending,
  })

  return {
    form,
    isPending,
    isLoading: marketQuery.isLoading || form.isLoading,
    onSubmit: form.handleSubmit(onSubmit),
    userAddress,
    borrowToken,
    collateralToken,
    unstakeError: unstakeError ?? form.error,
    max: maxUnstakeAssets,
  }
}
