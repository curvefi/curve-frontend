import { useConnection } from 'wagmi'
import { getSlippageType } from '@/dex/components/PagePool/utils'
import { ROUTE } from '@/dex/constants'
import { useCreatePoolAvailability } from '@/dex/queries/create-pool/create-pool-availability.query'
import { useCreatePoolEstimateGas } from '@/dex/queries/create-pool/create-pool-estimate-gas.query'
import {
  getCryptoLimits,
  getPoolLimits,
  MAX_POOL_TOKENS,
  METAPOOL_TOKEN_COUNT,
  MIN_POOL_TOKENS,
  STABLE_NG_LIMITS,
  TWOCRYPTO_TOKEN_COUNT,
} from '@/dex/queries/create-pool/create-pool.constants'
import { useTwoCryptoV31Blueprint } from '@/dex/queries/create-pool/two-crypto-blueprint.query'
import { usePool } from '@/dex/queries/pool.query'
import type { NetworkConfig } from '@/dex/types/main.types'
import { useWallet } from '@evm-ui/features/connect-wallet'
import { getChainName, getChainNativeCurrency } from '@evm-ui/features/connect-wallet/lib/wagmi/chains'
import { scanAddressPath } from '@legacy-ui/utils'
import { fromEntries, maybe, notFalsy } from '@primitives/objects.utils'
import {
  createPoolAssetRateField,
  createPoolAssetTypeField,
  createPoolOracleDecimalsField,
} from '@ui/features/create-pool/create-pool.utils'
import type { CreatePoolComputed, CreatePoolFormProps, CreatePoolInputs } from '@ui/features/create-pool/types'
import { useOnChangeCallback } from '@ui/features/forms'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { poolMaxAmountField } from '@ui/features/pool-forms/pool-form.utils'
import { mapQuery, q } from '@ui/features/queries/util'
import { useUserProfileStore } from '@ui/features/user-profile/store'
import { t } from '@ui/lib/i18n'
import { useCreatePoolMutation } from './create-pool.mutation'
import { checkStepsCompleted, getCreatePoolTypes, getDeploymentParams, getTokenDefaults } from './create-pool.utils'
import { createPoolFormValidationSuite } from './create-pool.validation'
import type { CreatePoolContext } from './types'
import { useCreatePoolTokens } from './useCreatePoolTokens'
import { useInitialLiquidity } from './useInitialLiquidity'

const defaultValues: CreatePoolInputs = {
  tokenCount: MIN_POOL_TOKENS,
  poolType: undefined,
  preset: 'custom',
  poolName: undefined,
  symbol: undefined,
  amplification: undefined,
  fee: undefined,
  feeMultiplier: undefined,
  priceOracleAveragingWindow: undefined,
  gamma: undefined,
  midFee: undefined,
  outFee: undefined,
  allowedExtraProfit: undefined,
  feeGamma: undefined,
  adjustmentStep: undefined,
  movingAverageHalfTime: undefined,
  addLiquidity: false,
  ...getTokenDefaults(MAX_POOL_TOKENS),
}

export function useCreatePoolForm(network: NetworkConfig): CreatePoolFormProps {
  const { chainId, blockchainId } = network
  const { address: userAddress, isConnected, isConnecting } = useConnection()
  const { connect } = useWallet()
  const deployment = useCreatePoolMutation({ chainId, networkId: blockchainId })
  const { poolAddress } = deployment
  const pool = usePool({ chainId, poolAddress }, deployment.isSuccess)
  const slippage = useUserProfileStore(state => state.maxSlippage[maybe(pool.data, getSlippageType) ?? 'stable'])
  const inputs = useFormValues({ defaultValues, context: { chainId, userAddress, poolAddress, slippage } })
  const { params, isDebouncing } = inputs
  const { tokenCount, poolType, addLiquidity, basePool_1 } = params

  const availability = useCreatePoolAvailability({ chainId, poolType })
  const poolTypes = getCreatePoolTypes(network, tokenCount, !!basePool_1)
  const supported = poolTypes.some(type => type.id === poolType && !type.disabled)
  const needsBlueprint = supported && poolType === 'cryptoswap' && tokenCount === TWOCRYPTO_TOKEN_COUNT
  const blueprint = useTwoCryptoV31Blueprint({ chainId }, needsBlueprint)

  const inputsDisabled = deployment.isPending || !!poolAddress || deployment.isSuccess
  const tokenProps = useCreatePoolTokens({ network, inputs, inputsDisabled })
  const { tokens, maxAmounts } = tokenProps

  const liquidity = useInitialLiquidity({
    inputs,
    deployment,
    pool,
    rates: tokens.map(token => token?.stableswap?.rate.data),
  })
  const { decimals, isSeed, expectedLp } = liquidity
  const isPending = deployment.isPending || liquidity.isPending

  const balances = addLiquidity && maxAmounts && fromEntries(maxAmounts.map((max, i) => [poolMaxAmountField(i), max]))
  const computed = { ...balances, ...(needsBlueprint && { isTwoCryptoV31: blueprint }) }

  const seeding = poolAddress && addLiquidity && !liquidity.isSuccess

  const form = useFormValidation<CreatePoolInputs, CreatePoolContext, CreatePoolComputed>({
    inputs,
    validation: createPoolFormValidationSuite,
    computed: seeding
      ? { ...computed, decimals, isSeed, expectedLp }
      : {
          ...computed,
          ...fromEntries(
            notFalsy(
              ...tokens.map((token, i) =>
                maybe(token?.stableswap, ({ type }) => [createPoolAssetTypeField(i), type] as const),
              ),
            ),
          ),
          ...fromEntries(
            notFalsy(
              ...tokens.map((token, i) =>
                maybe(token?.stableswap, ({ rate }) => [createPoolAssetRateField(i), rate] as const),
              ),
            ),
          ),
          ...fromEntries(
            notFalsy(
              ...tokens.map((token, i) =>
                maybe(token?.stableswap?.oracleDecimals, query => [createPoolOracleDecimalsField(i), query] as const),
              ),
            ),
          ),
        },
    isSubmitting: isPending,
    disabled: poolAddress ? !addLiquidity || liquidity.isSuccess : !supported || deployment.isSuccess,
  })

  const fee = useCreatePoolEstimateGas(
    { ...getDeploymentParams(form.params), chainId, userAddress },
    (!needsBlueprint || blueprint.data != null) && !inputsDisabled && !isDebouncing,
  )

  const onSubmit = form.handleSubmit(poolAddress ? liquidity.onSubmit : deployment.onSubmit)

  useOnChangeCallback(poolAddress && !form.isDisabled && liquidity.status === 'idle', onSubmit)

  return {
    ...tokenProps,
    form,
    blockchainId,
    userAddress,
    wallet: { connect, isConnected, isConnecting },
    network: { name: getChainName(chainId), nativeCurrency: getChainNativeCurrency(chainId)! },
    poolListUrl: ROUTE.pools({ blockchainId }),
    poolTypes,
    limits: {
      ...STABLE_NG_LIMITS,
      ...getPoolLimits(poolType, getCryptoLimits(poolType, tokenCount, needsBlueprint && blueprint.data)),
      tokens: { min: MIN_POOL_TOKENS, max: basePool_1 ? METAPOOL_TOKEN_COUNT : MAX_POOL_TOKENS },
    },
    availability: mapQuery(availability, data => data.tokenCounts),
    firstLiquidityInputOnly: true,
    creationFee: mapQuery(fee, data => data.estGasCost),
    expectedLp: q(expectedLp),
    created: maybe(poolAddress, poolAddress => ({
      explorerUrl: scanAddressPath(chainId, poolAddress)!,
      depositUrl: ROUTE.pool({ blockchainId, poolAddress }),
    })),
    transactions: notFalsy(
      { label: t`Deploy pool`, status: deployment.status },
      addLiquidity && { label: t`Add liquidity`, status: liquidity.status },
    ),
    isPending,
    inputsDisabled,
    isFunded: liquidity.isSuccess,
    isLoading: form.isLoading,
    completed: checkStepsCompleted(form, { supported }),
    error: form.error ?? deployment.error ?? liquidity.error,
    onSubmit,
  }
}
