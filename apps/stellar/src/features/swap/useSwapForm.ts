import { asAddress } from '@/stellar/features/connect-wallet/address'
import { useWallet } from '@/stellar/features/connect-wallet/useWallet'
import { usePoolTokens } from '@/stellar/features/pool/usePoolTokens'
import { useQuoteQueries } from '@/stellar/features/swap/useQuoteQueries'
import { useSwapPriceImpact } from '@/stellar/features/swap/useSwapPriceImpact'
import { STELLAR_SLIPPAGE_TYPE } from '@/stellar/lib/pool.constants'
import { useSwapMutation } from '@/stellar/mutations/swap.mutation'
import { usePoolConfig } from '@/stellar/queries/pool/pool-config.query'
import { usePoolReserves } from '@/stellar/queries/pool/pool-reserves.query'
import type { PoolFormContext, PoolQuery } from '@/stellar/queries/query-types'
import { swapFormValidationSuite } from '@/stellar/queries/validation/swap.validation'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import type { SwapQuote, SwapValues } from '@ui/features/pool-forms/swap/swap-form.utils'
import { useSwapFormActions } from '@ui/features/pool-forms/swap/useSwapFormActions'
import { DISABLED_Q, mapQuery } from '@ui/features/queries/util'
import { useUserProfileStore } from '@ui/features/user-profile/store'
import { shouldBlockTransaction } from '@ui/lib/price-impact.util'
import { useSwapLowExchangeRate } from './useSwapLowExchangeRate'

const userDefaultValues = { inputAmount: undefined, outputAmount: undefined, editedSide: 'pay' } as const

export function useSwapForm(poolParams: PoolQuery) {
  const { network, pool } = poolParams
  const { address: account, connect, isConnected, isConnecting } = useWallet()
  const config = usePoolConfig(poolParams)
  const tokenAddresses = mapQuery(config, config => config.tokens)
  const slippage = useUserProfileStore(state => state.maxSlippage[STELLAR_SLIPPAGE_TYPE])
  const inputs = useFormValues<SwapValues, PoolFormContext>({
    defaultValues: { ...userDefaultValues, isWrapped: false, fromIndex: 0, toIndex: 1 },
    context: { network, pool, account, slippage },
  })
  const { reset, values } = inputs
  const { fromIndex, toIndex, editedSide } = values
  const { tokens, poolDecimals: decimals, maxAmounts } = usePoolTokens({ ...inputs.params, tokenAddresses })
  const reserves = usePoolReserves({ ...poolParams, decimals: decimals.data }, editedSide === 'receive')
  const max = maxAmounts?.[fromIndex] ?? DISABLED_Q
  const maxOutput = mapQuery(reserves, reserves => reserves[toIndex])
  const params = { ...inputs.params, decimals: decimals.data, maxAmount: max.data, maxOutput: maxOutput.data }
  const { inputAmount, expectedOutput, exchangeRate } = useQuoteQueries(params)
  const lowExchangeRate = useSwapLowExchangeRate(params, exchangeRate)
  const priceImpact = useSwapPriceImpact({ ...params, inputAmount: inputAmount.data }, expectedOutput)

  const {
    onSubmit: submit,
    isPending,
    error: swapError,
  } = useSwapMutation({
    context: inputs.context,
    tokens: tokenAddresses.data,
    onReset: () => reset(userDefaultValues),
  })
  const form = useFormValidation<SwapValues, PoolFormContext, SwapQuote>({
    inputs,
    validation: swapFormValidationSuite(slippage),
    computed: {
      decimals,
      maxAmount: max,
      expectedOutput,
      ...{ pay: { outputAmount: expectedOutput }, receive: { inputAmount, maxOutput } }[editedSide],
    },
    isSubmitting: isPending,
    disabled: shouldBlockTransaction(priceImpact) || !!lowExchangeRate.error || lowExchangeRate.data === undefined,
  })
  const { onSubmit, lowRateModal } = useSwapFormActions({
    handleSubmit: form.handleSubmit,
    lowExchangeRate,
    onConfirmed: submit,
  })
  const fromSymbol = tokens?.[fromIndex]?.data?.symbol
  const toSymbol = tokens?.[toIndex]?.data?.symbol
  return {
    form,
    tokens,
    fromSymbol,
    toSymbol,
    inputAmount,
    expectedOutput,
    exchangeRate,
    priceImpact,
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
    isLoading: form.isLoading || config.isLoading || priceImpact.isLoading || lowExchangeRate.isLoading,
    wallet: { connect, isConnected, isConnecting },
    userAddress: asAddress(account),
    error: swapError ?? lowExchangeRate.error ?? form.error,
    onSubmit,
  }
}
