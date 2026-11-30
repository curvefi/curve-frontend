import { zeroAddress } from 'viem'
import { useMarketAlert } from '@/llamalend/features/market-list/hooks/useMarketAlert'
import type { LlamaNetwork } from '@/llamalend/llamalend.types'
import { useStakeMutation } from '@/llamalend/mutations/stake.mutation'
import { useMarketSupplyGaugeStatus } from '@/llamalend/queries/market/market-gauge-status.query'
import { useStakeIsApproved } from '@/llamalend/queries/supply/supply-stake-approved.query'
import {
  type AssetsToSharesParams,
  type AssetsToSharesQuery,
  requireVault,
  type StakeCalculatedValues,
  type StakeFormValues,
  stakeFormValidationSuite,
  userSupplyVaultAssetsValidationSuite,
} from '@/llamalend/queries/validation/supply.validation'
import { useLowSolvencyAction } from '@/llamalend/widgets/action-card/hooks/useLowSolvencyAction'
import { marketFormActions } from '@/llamalend/widgets/action-card/marketFormActions'
import type { IChainId as LlamaChainId } from '@curvefi/llamalend-api/lib/interfaces'
import type { UserMarketParams } from '@evm-ui/queries/query-types'
import { MarketType } from '@evm-ui/types/market'
import type { Decimal } from '@primitives/decimal.utils'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { queryFactory } from '@ui/features/queries/factory'
import { mapQuery, q } from '@ui/features/queries/util'
import { useMarketContext } from '../../market-context'
import { useVaultUserBalances } from './useVaultUserBalances'

const userDefaultValues = { stakeAssets: undefined }

const { useQuery: useStakeAssetsToShares } = queryFactory({
  queryKey: ({ chainId, marketId, userAddress, assets }: AssetsToSharesParams) =>
    ({ name: 'stake.assetsToShares', chainId, marketId, userAddress, assets }) as const,
  queryFn: async ({ marketId, assets }: AssetsToSharesQuery) =>
    (await requireVault(marketId).vault.convertToShares(assets)) as Decimal,
  category: 'llamalend.supply',
  validationSuite: userSupplyVaultAssetsValidationSuite,
})

export const useStakeForm = <ChainId extends LlamaChainId>({ network }: { network: LlamaNetwork<ChainId> }) => {
  const { marketId, controllerAddress, tokens, gaugeAddress, userAddress } = useMarketContext<ChainId>()
  const { chainId } = network
  const gaugeStatus = useMarketSupplyGaugeStatus({ chainId, marketId })
  const gauge = gaugeAddress && gaugeAddress !== zeroAddress ? { status: gaugeStatus.data } : undefined
  const marketAlert = useMarketAlert(chainId, controllerAddress, MarketType.Lend)
  const lowSolvency = useLowSolvencyAction({ controllerAddress, marketType: MarketType.Lend, chainId })
  const disabledAlert = (marketAlert?.isDepositDisabled ? marketAlert : undefined) ?? lowSolvency.disabledAlert

  const { borrowToken, collateralToken } = tokens

  const inputs = useFormValues<StakeFormValues, UserMarketParams<ChainId>>({
    defaultValues: { ...userDefaultValues, isFull: false },
    context: { chainId, marketId, userAddress },
  })
  const userBalances = useVaultUserBalances(inputs.params)
  const maxStakeAssets = {
    ...mapQuery(userBalances, d => d.depositedSharesAmount),
    fieldName: 'maxStakeAssets' as const,
  }
  const maxStakeShares = mapQuery(userBalances, d => d.depositedShares)

  const convertedStakeShares = useStakeAssetsToShares({ ...inputs.params, assets: inputs.params.stakeAssets })

  const {
    onSubmit: stake,
    isPending,
    error: stakeError,
  } = useStakeMutation({ marketId, network, onReset: () => inputs.reset(userDefaultValues), userAddress })

  const form = useFormValidation<StakeFormValues, UserMarketParams<ChainId>, StakeCalculatedValues>({
    inputs,
    validation: stakeFormValidationSuite,
    computed: { maxStakeAssets, stakeShares: inputs.params.isFull ? maxStakeShares : convertedStakeShares },
    isSubmitting: isPending,
    disabled: !!disabledAlert || !gauge,
  })
  const { values, params, formState } = form

  const { onSubmit, solvencyModal, ...formActions } = marketFormActions({
    handleSubmit: form.handleSubmit,
    lowSolvency,
    onConfirmed: stake,
  })

  return {
    form,
    values,
    params,
    isPending,
    isLoading: !marketId || form.isLoading || formActions.isLoading,
    onSubmit,
    userAddress,
    borrowToken,
    collateralToken,
    error: formActions.error ?? stakeError ?? form.error,
    max: maxStakeAssets,
    isApproved: q(useStakeIsApproved(params)),
    gauge,
    formErrors: formState.visibleErrors,
    disabledAlert,
    solvencyModal,
  }
}
