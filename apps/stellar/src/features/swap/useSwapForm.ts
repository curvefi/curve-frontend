import { asAddress } from '@/stellar/features/connect-wallet/address'
import { useWallet } from '@/stellar/features/connect-wallet/useWallet'
import { usePoolTokens } from '@/stellar/features/pool/usePoolTokens'
import { useQuoteQueries } from '@/stellar/features/swap/useQuoteQueries'
import { useSwapPriceImpact } from '@/stellar/features/swap/useSwapPriceImpact'
import { STELLAR_DEFAULT_SLIPPAGE } from '@/stellar/lib/pool.constants'
import { useSwapMutation } from '@/stellar/mutations/swap.mutation'
import { usePoolConfig } from '@/stellar/queries/pool/pool-config.query'
import { usePoolReserves } from '@/stellar/queries/pool/pool-reserves.query'
import type { PoolQuery } from '@/stellar/queries/query-types'
import { swapFormValidationSuite } from '@/stellar/queries/validation/swap.validation'
import type { Decimal } from '@primitives/decimal.utils'
import { useFormSync } from '@ui/features/forms'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import type { SwapValues, SwapComputed } from '@ui/features/pool-forms/swap/swap-form.utils'
import { useSwapFormActions } from '@ui/features/pool-forms/swap/useSwapFormActions'
import { combineQueries } from '@ui/features/queries/combine'
import { DISABLED_Q, mapQuery } from '@ui/features/queries/util'
import { shouldBlockTransaction } from '@ui/lib/price-impact.util'
import type { SwapFormContext } from './types'
import { useSwapLowExchangeRate } from './useSwapLowExchangeRate'

const userDefaultValues = { inputAmount: undefined, outputAmount: undefined, editedSide: 'pay' } as const

export function useSwapForm(poolParams: PoolQuery) {
  const { network, pool } = poolParams
  const { address: account, connect, isConnected, isConnecting } = useWallet()
  const config = usePoolConfig(poolParams)
  const tokenAddresses = mapQuery(config, config => config.tokens)
  const inputs = useFormValues<SwapValues, SwapFormContext>({
    defaultValues: {
      ...userDefaultValues,
      isWrapped: false,
      fromIndex: 0,
      toIndex: 1,
      slippage: STELLAR_DEFAULT_SLIPPAGE,
    },
    context: { network, pool, account },
  })
  const { reset, values } = inputs
  const { fromIndex, toIndex, editedSide } = values
  const { tokens, decimals: tokenDecimals, maxAmounts } = usePoolTokens({ ...inputs.params, tokenAddresses }) ?? {}
  const decimals = combineQueries([config, ...(tokenDecimals ?? [])], (_, ...decimals) => decimals)
  const reserves = usePoolReserves({ ...inputs.params, decimals: decimals.data })
  const max = maxAmounts?.[fromIndex] ?? DISABLED_Q
  const maxOutput = mapQuery(reserves, reserves => reserves[toIndex])
  const params = { ...inputs.params, decimals: decimals.data, maxAmount: max.data, maxOutput: maxOutput.data }
  const { inputAmount, expectedOutput, exchangeRate } = useQuoteQueries(params)
  const lowExchangeRate = useSwapLowExchangeRate(params, exchangeRate)
  const priceImpact = useSwapPriceImpact({ ...params, inputAmount: inputAmount.data }, expectedOutput)

  useFormSync(inputs, { inputAmount: inputAmount.data }, editedSide === 'receive')
  useFormSync(inputs, { outputAmount: expectedOutput.data }, editedSide === 'pay')

  const {
    onSubmit: submit,
    isPending: isSwapping,
    error: swapError,
  } = useSwapMutation({
    ...poolParams,
    account,
    tokens: tokenAddresses.data ?? [],
    onReset: () => reset(userDefaultValues),
  })
  const form = useFormValidation<SwapValues, SwapFormContext, SwapComputed>({
    inputs,
    validation: swapFormValidationSuite,
    computed: { decimals, maxAmount: max, maxOutput, expectedOutput },
    isSubmitting: isSwapping,
    disabled: shouldBlockTransaction(priceImpact) || !!lowExchangeRate.error || lowExchangeRate.data === undefined,
  })
  const { onSubmit, lowRateModal } = useSwapFormActions({
    handleSubmit: form.handleSubmit,
    lowExchangeRate,
    onConfirmed: submit,
  })
  const isPending = isSwapping
  const fromSymbol = tokens?.[fromIndex]?.data?.symbol
  const toSymbol = tokens?.[toIndex]?.data?.symbol
  return {
    form,
    tokens,
    fromSymbol,
    toSymbol,
    params: form.params,
    inputAmount,
    expectedOutput,
    max,
    canSwapWrapped: false,
    lowExchangeRate,
    lowRateModal: {
      ...lowRateModal,
      exchangeRate: exchangeRate.data,
      expectedOutput: expectedOutput.data,
      fromSymbol,
      toSymbol,
    },
    isPending,
    isDisabled: form.isDisabled,
    isLoading:
      form.isLoading || config.isLoading || inputAmount.isLoading || priceImpact.isLoading || lowExchangeRate.isLoading,
    wallet: { connect, isConnected, isConnecting },
    userAddress: asAddress(account),
    error: swapError ?? lowExchangeRate.error ?? form.error,
    formErrors: form.formState.visibleErrors,
    onSlippageChange: (newSlippage: Decimal) => form.update({ slippage: newSlippage }, { mode: 'immediate' }),
    // TODO: Remove this callback after DEX migrates; use immediate updates directly in the shared controls.
    onSettingsChange: (updates: Partial<SwapValues>) => form.update(updates, { mode: 'immediate' }),
    onSubmit,
  }
}
