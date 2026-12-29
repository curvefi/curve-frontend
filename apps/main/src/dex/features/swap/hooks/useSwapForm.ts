import { useEffect } from 'react'
import { useConnection } from 'wagmi'
import { getSlippageType } from '@/dex/components/PagePool/utils'
import { usePoolTokens } from '@/dex/features/pool/usePoolTokens'
import { usePoolContext } from '@/dex/features/pool-context'
import type { PoolFormContext } from '@/dex/mutations/usePoolMutation'
import { hasWrapped } from '@/dex/pool.utils'
import { usePoolCurrencyReserves } from '@/dex/queries/pool-currency-reserves.query'
import { useSwapPriceImpact } from '@/dex/queries/swap/swap-price-impact.query'
import { isLoading, useWallet } from '@evm-ui/features/connect-wallet'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import type { SwapQuote, SwapValues } from '@ui/features/pool-forms/swap/swap-form.utils'
import { useSwapFormActions } from '@ui/features/pool-forms/swap/useSwapFormActions'
import { DISABLED_Q, mapQuery, q } from '@ui/features/queries/util'
import { useUserProfileStore } from '@ui/features/user-profile/store'
import { shouldBlockTransaction } from '@ui/lib/price-impact.util'
import { useSwapMutation } from '../swap.mutation'
import { swapFormValidationSuite } from '../swap.validation'
import { useQuoteQueries } from './useQuoteQueries'
import { useSwapLowExchangeRate } from './useSwapLowExchangeRate'
import { useSwapMaxAmount } from './useSwapMaxAmount'

const userDefaultValues = { inputAmount: undefined, outputAmount: undefined, editedSide: 'pay' } as const

export const useSwapForm = () => {
  const {
    chainId,
    blockchainId,
    poolAddress,
    pool: poolQuery,
    isWrapped: initialWrapped,
    setIsWrapped,
  } = usePoolContext()
  const { address: userAddress } = useConnection()
  const { connect, connectState, wallet } = useWallet()
  const { data: pool } = poolQuery
  const slippageType = getSlippageType(pool)
  const slippage = useUserProfileStore(state => state.maxSlippage[slippageType ?? 'stable'])
  const inputs = useFormValues<SwapValues, PoolFormContext>({
    context: { chainId, poolAddress, userAddress, slippage },
    defaultValues: { ...userDefaultValues, fromIndex: 0, toIndex: 1, isWrapped: initialWrapped },
  })
  const { values, reset } = inputs
  const { isWrapped, fromIndex, toIndex, editedSide } = values
  const { tokens, tokenAddresses, decimals, balances } = usePoolTokens({
    chainId,
    blockchainId,
    pool,
    userAddress,
    isWrapped,
  })
  const maxOutput = mapQuery(
    usePoolCurrencyReserves(inputs.params, editedSide === 'receive'),
    reserves => reserves.tokens[toIndex]?.balance,
  )
  const quoteParams = { ...inputs.params, decimals, maxOutput: maxOutput.data }
  const { inputAmount, expectedOutput, exchangeRate } = useQuoteQueries(quoteParams)
  const lowExchangeRate = useSwapLowExchangeRate({ ...values, tokenAddresses, exchangeRate })
  const priceImpact = q(useSwapPriceImpact({ ...quoteParams, inputAmount }))
  const max = useSwapMaxAmount({
    params: quoteParams,
    tokenAddress: tokenAddresses[fromIndex],
    balance: balances[tokenAddresses[fromIndex]] ?? DISABLED_Q,
  })

  useEffect(() => setIsWrapped(isWrapped), [isWrapped, setIsWrapped])
  useEffect(
    () => reset({ ...userDefaultValues, fromIndex: 0, toIndex: 1 }),
    [reset, isWrapped, chainId, poolAddress, userAddress],
  )

  const {
    onSubmit: submit,
    isPending,
    error,
  } = useSwapMutation({ context: inputs.context, onReset: () => reset(userDefaultValues) })
  const form = useFormValidation<SwapValues, PoolFormContext, SwapQuote>({
    inputs,
    validation: swapFormValidationSuite(slippage),
    computed: {
      decimals: mapQuery(poolQuery, () => decimals),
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

  const [fromSymbol, toSymbol] = [fromIndex, toIndex].map(i => tokens?.[i]?.data?.symbol)
  return {
    form,
    slippageType,
    tokens,
    expectedOutput,
    exchangeRate,
    priceImpact,
    max,
    canSwapWrapped: !!hasWrapped(pool),
    fromSymbol,
    toSymbol,
    wallet: { connect, isConnected: !!wallet, isConnecting: isLoading(connectState) },
    userAddress,
    onSubmit,
    lowExchangeRate,
    lowRateModal: {
      ...lowRateModal,
      exchangeRate: exchangeRate.data,
      expectedOutput: expectedOutput.data,
      fromSymbol,
      toSymbol,
    },
    isPending,
    isLoading: form.isLoading || priceImpact.isLoading || lowExchangeRate.isLoading,
    error: error ?? lowExchangeRate.error ?? form.error,
  }
}
