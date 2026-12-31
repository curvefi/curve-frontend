import { useState } from 'react'
import { asAddress, asStellarContract } from '@/stellar/features/connect-wallet/address'
import { getStellarTransactionFees } from '@/stellar/features/connect-wallet/stellar-wallet-kit/transaction'
import { useWallet } from '@/stellar/features/connect-wallet/useWallet'
import { usePoolTokens } from '@/stellar/features/pool/usePoolTokens'
import { rateAdjustedValue } from '@/stellar/lib/amounts'
import { STELLAR_NETWORKS } from '@/stellar/lib/networks'
import { useCreatePoolMutation } from '@/stellar/mutations/create-pool.mutation'
import { useCreatePoolSimulation } from '@/stellar/queries/create-pool/create-pool-simulation.query'
import type { NetworkQuery } from '@/stellar/queries/query-types'
import { useTokenUsdRates } from '@/stellar/queries/token/token-usd-rate.query'
import { createPoolFormValidationSuite } from '@/stellar/queries/validation/create-pool.validation'
import { StellarPages } from '@/stellar/routes/routes'
import { completeArray } from '@primitives/array.utils'
import { fromEntries, maybe, notFalsy, notFalsyArray, range, recordEntries } from '@primitives/objects.utils'
import {
  createPoolTokenDecimalsField,
  createPoolTokenField,
  getCreatePoolLiquidityFields,
  getCreatePoolTokenDefaults,
  getCreatePoolTokens,
  getTokenSwap,
} from '@ui/features/create-pool/create-pool.utils'
import type {
  CreatePoolComputed,
  CreatePoolFormProps,
  CreatePoolFormValues,
  CreatePoolInputs,
  CreatePoolValidatedForm,
} from '@ui/features/create-pool/types'
import { useFormSync } from '@ui/features/forms'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { getPoolDefaultValues, poolAmountField, poolMaxAmountField } from '@ui/features/pool-forms/pool-form.utils'
import { combineQueries } from '@ui/features/queries/combine'
import { DISABLED_Q, mapQuery } from '@ui/features/queries/util'
import { fromWei } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { STELLAR_POOL_LIMITS } from './constants'
import { getCreatePoolTypes, getCreatePoolValues, getPoolTypeDefaults } from './create-pool.utils'
import type { CreatePoolFormContext } from './types'
import { useCreatePoolFactory } from './useCreatePoolFactory'
import { useCreatePoolTokenOptions } from './useCreatePoolTokenOptions'
import { useInitialLiquidity } from './useInitialLiquidity'

const userDefaultValues = {
  tokenCount: STELLAR_POOL_LIMITS.tokens.min,
  ...getCreatePoolTokenDefaults(STELLAR_POOL_LIMITS.tokens.min),
  poolType: undefined,
  preset: 'custom',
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
  poolName: undefined,
  symbol: undefined,
  addLiquidity: false,
  ...getPoolDefaultValues(STELLAR_POOL_LIMITS.tokens.min),
} satisfies CreatePoolInputs

function checkStepsCompleted({ values, params, formState }: CreatePoolValidatedForm) {
  const { addLiquidity, tokenCount } = values
  const currentValues: CreatePoolFormValues = { ...params, ...values }
  const steps = recordEntries({
    tokens: ['tokenCount', ...range(tokenCount).map(createPoolTokenField)],
    'pool-type': ['poolType'],
    parameters: ['amplification', 'fee', 'feeMultiplier', 'priceOracleAveragingWindow'],
    liquidity: notFalsyArray(['poolType'], addLiquidity && getCreatePoolLiquidityFields(tokenCount)),
    name: ['poolName', 'symbol'],
  } satisfies Record<string, (keyof CreatePoolFormValues)[]>)
  const nextStepIndex = steps.findIndex(([, fields]) =>
    fields.some(field => currentValues[field] == null || formState.errors[field]),
  )
  return fromEntries(steps.map(([step], index) => [step, nextStepIndex < 0 || index < nextStepIndex]))
}

export function useCreatePoolForm({ network: networkId }: NetworkQuery): CreatePoolFormProps {
  const network = STELLAR_NETWORKS[networkId]
  const { nativeCurrency, explorerUrl } = network
  const poolTypes = getCreatePoolTypes(networkId)
  const { address: account, connect, isConnected, isConnecting } = useWallet()
  const [tokenSearch, setTokenSearch] = useState('')
  const tokenOptions = useCreatePoolTokenOptions(networkId, tokenSearch, account)
  const inputs = useFormValues<CreatePoolInputs, CreatePoolFormContext>({
    defaultValues: { ...userDefaultValues, ...getPoolTypeDefaults(poolTypes) },
    context: { network: networkId, account },
  })
  const { values, dirtyFields, update, isDebouncing } = inputs
  const tokens = getCreatePoolTokens(values, values.tokenCount)
  const factoryQuery = useCreatePoolFactory(inputs.params)
  const { factory, implementationIndex, wasmHash, isAvailable: hasFactory } = factoryQuery.data ?? {}
  const deployment = useCreatePoolMutation({ network: networkId, factory, implementationIndex, wasmHash })
  const created = deployment.data
  const coins = tokens.map(token => asStellarContract(token?.address))
  const selectedCoins = notFalsy(...coins)
  const { decimals, decimalsData, maxAmounts } = usePoolTokens({
    network: networkId,
    account,
    tokenAddresses: values.addLiquidity ? completeArray(coins) : undefined,
  })

  // Suggest names from tokens; preserve names the user has edited.
  const symbols = notFalsy(...tokens.map(token => token?.symbol))
  useFormSync(inputs, { poolName: symbols.join('/') || undefined }, !dirtyFields.poolName)
  useFormSync(inputs, { symbol: symbols.join('') || undefined }, !dirtyFields.symbol)

  const simulation = useCreatePoolSimulation(
    { ...getCreatePoolValues(inputs.params), network: networkId, account, factory, implementationIndex, wasmHash },
    !isDebouncing,
  )
  const liquidity = useInitialLiquidity({
    params: inputs.params,
    pool: created?.pool,
    autoDeposit: created?.values.addLiquidity && created.values,
    decimals: decimalsData,
  })

  const isPending = deployment.isPending || liquidity.isPending
  const form = useFormValidation<CreatePoolInputs, CreatePoolFormContext, CreatePoolComputed>({
    inputs,
    validation: createPoolFormValidationSuite,
    computed: {
      ...maybe(decimals, queries =>
        fromEntries(queries.map((query, index) => [createPoolTokenDecimalsField(index), query])),
      ),
      ...maybe(maxAmounts, queries => fromEntries(queries.map((query, index) => [poolMaxAmountField(index), query]))),
    },
    isSubmitting: isPending,
    disabled: liquidity.isSuccess || !hasFactory || !!factoryQuery.error,
  })
  const amounts = range(values.tokenCount).map(index => values[poolAmountField(index)])
  const prices = useTokenUsdRates({ network: networkId, tokenAddresses: selectedCoins })

  return {
    form,
    tokens,
    maxAmounts,
    totalDepositValueUsd: combineQueries(
      coins.map(coin => (coin ? prices[coin] : DISABLED_Q)),
      (...rates) => rateAdjustedValue(amounts, rates),
    ),
    network,
    blockchainId: networkId,
    limits: STELLAR_POOL_LIMITS,
    poolListUrl: StellarPages.pools({ network: networkId }),
    poolTypes,
    tokenSearch,
    onTokenSearch: setTokenSearch,
    tokenOptions,
    availability: mapQuery(factoryQuery, data => data.tokenCounts),
    wallet: { connect, isConnected, isConnecting },
    userAddress: asAddress(account),
    creationFee: mapQuery(simulation, transaction =>
      fromWei(getStellarTransactionFees(transaction).fee, nativeCurrency.decimals),
    ),
    created: maybe(created, ({ pool }) => ({
      explorerUrl: `${explorerUrl}contract/${pool}`,
      depositUrl: StellarPages.pool({ network: networkId, pool }),
    })),
    expectedLp: liquidity.expectedLp,
    isFunded: liquidity.isSuccess,
    transactions: notFalsy(
      { label: t`Deploy pool`, status: deployment.status },
      values.addLiquidity && { label: t`Add liquidity`, status: liquidity.status },
    ),
    isPending,
    isLoading: form.isLoading || factoryQuery.isLoading || simulation.isLoading || liquidity.isLoading,
    inputsDisabled: isPending || !!created,
    completed: checkStepsCompleted(form), // TODO: Show a read-only result after success so refreshed wallet balances can't undo completed steps.
    setTokens: tokens =>
      update(
        {
          tokenCount: tokens.length,
          ...getCreatePoolTokenDefaults(values.tokenCount, tokens),
          ...getPoolDefaultValues(values.tokenCount),
        },
        { mode: 'immediate' },
      ),
    swapTokens: indexFrom => {
      const { tokens, amounts, prices } = getTokenSwap(values, indexFrom)
      update({ ...getCreatePoolTokenDefaults(values.tokenCount, tokens), ...amounts, ...prices }, { mode: 'immediate' })
    },
    error: deployment.error ?? liquidity.error ?? form.error,
    onSubmit: form.handleSubmit(values => (created ? liquidity.onSubmit(values) : deployment.onSubmit(values))),
  }
}
