import { useEffect } from 'react'
import { asAddress } from '@/stellar/features/connect-wallet/address'
import { useWallet } from '@/stellar/features/connect-wallet/useWallet'
import { usePoolTokens } from '@/stellar/features/pool/usePoolTokens'
import { STELLAR_DEFAULT_SLIPPAGE } from '@/stellar/lib/pool.constants'
import { useWithdrawMutation } from '@/stellar/mutations/withdraw.mutation'
import { usePoolInfo } from '@/stellar/queries/pool/pool-info.query'
import { usePoolSnapshot } from '@/stellar/queries/pool/pool-snapshot.query'
import type { PoolQuery } from '@/stellar/queries/query-types'
import { useTokenBalance } from '@/stellar/queries/token/token-balance.query'
import { oneCoinWithdrawFormValidationSuite } from '@/stellar/queries/validation/withdraw.validation'
import { useWithdrawMaxAmount } from '@/stellar/queries/withdraw/withdraw-max-amounts.query'
import { useWithdrawOneCoinQuote } from '@/stellar/queries/withdraw/withdraw-one-coin-quote.query'
import type { Decimal } from '@primitives/decimal.utils'
import { maybes } from '@primitives/objects.utils'
import { useForm, useFormSync } from '@ui/features/forms'
import { LP_TOKEN_DECIMALS } from '@ui/features/pool-forms/pool-form.utils'
import { useWithdrawQuoteQueries } from '@ui/features/pool-forms/withdraw/useWithdrawQuoteQueries'
import {
  oneCoinWithdrawDefaultValues as userDefaultValues,
  type OneCoinWithdrawFormValues,
} from '@ui/features/pool-forms/withdraw/withdraw-form.utils'
import { mapQuery, q } from '@ui/features/queries/util'
import { useFormDebounce } from '@ui/hooks/useDebounce'
import { decimalEqual } from '@ui/lib/decimal'
import { shouldBlockTransaction } from '@ui/lib/price-impact.util'
import { useWithdrawPriceImpact } from './useWithdrawPriceImpact'

const formOptions = {
  validation: oneCoinWithdrawFormValidationSuite,
  defaultValues: {
    ...userDefaultValues,
    quotedAmount: undefined,
    tokenIndex: 0,
    poolReserve: undefined,
    maxLpAmount: undefined,
    decimals: undefined,
    supply: undefined,
    seedLock: undefined,
    expectedLp: undefined,
    slippage: STELLAR_DEFAULT_SLIPPAGE,
  },
}

export function useOneCoinWithdrawForm(poolParams: PoolQuery) {
  const { network, pool } = poolParams
  const { address: account, connect, isConnected, isConnecting } = useWallet()
  const info = usePoolInfo(poolParams)
  const tokenAddresses = mapQuery(info, ({ coins }) => coins)
  const { tokens, decimals } = usePoolTokens({ ...poolParams, account, tokenAddresses }) ?? {}
  const snapshot = usePoolSnapshot({ ...poolParams, decimals: mapQuery(info, ({ coin_decimals }) => coin_decimals) })
  const { lp_supply: supply, active_balances: reserves } = snapshot.data ?? {}
  const lpBalance = q(useTokenBalance({ network, token: pool, account, decimals: LP_TOKEN_DECIMALS }))
  const form = useForm<OneCoinWithdrawFormValues>(formOptions)
  const { values, formState, reset, update, handleSubmit } = form
  const [debounced, isDebouncing] = useFormDebounce(values, userDefaultValues)
  const index = values.tokenIndex
  const { max, expectedLp, quotedAmount, minimumReceived, params, priceImpact } = useWithdrawQuoteQueries({
    poolParams: { ...poolParams, account },
    values,
    debounced,
    isDebouncing,
    decimals,
    lpBalance,
    useWithdrawMaxAmount,
    useWithdrawOneCoinQuote,
    useWithdrawPriceImpact,
  })

  useFormSync(form, {
    decimals: info.data?.coin_decimals,
    supply,
    seedLock: info.data?.min_locked_liquidity,
    maxLpAmount: lpBalance.data,
    poolReserve: reserves?.[index],
    expectedLp: expectedLp.data,
    quotedAmount: quotedAmount.data,
  })
  useFormSync(form, { amount: max.data }, values.isMax)
  useEffect(() => reset(userDefaultValues), [reset, network, pool, account])

  const {
    onSubmit,
    isPending: isWithdrawing,
    error,
  } = useWithdrawMutation({
    ...poolParams,
    account,
    tokens: tokenAddresses.data,
    expectedLp: expectedLp.data,
    onReset: () => reset(userDefaultValues),
  })
  const isPending = formState.isSubmitting || isWithdrawing
  const onMax = () => update({ amount: max.data, isMax: true })
  return {
    form,
    tokens,
    index,
    max,
    params,
    network,
    minimumReceived,
    expectedLp,
    lpBalance: q(lpBalance),
    priceImpact,
    hasStaked: false,
    toSymbol: tokens?.[index]?.data?.symbol,
    isPending,
    inputDisabled: isPending || !tokens?.[index]?.data || !supply || !+supply,
    isDisabled: isPending || isDebouncing || !formState.isValid || shouldBlockTransaction(priceImpact),
    isLoading: isPending || info.isLoading || priceImpact.isLoading || expectedLp.isLoading,
    wallet: { connect, isConnected, isConnecting },
    userAddress: asAddress(account),
    error,
    formErrors: formState.visibleErrors,
    onSubmit: handleSubmit(onSubmit),
    onSlippageChange: (slippage: Decimal) => update({ slippage }),
    onCoinChange: (tokenIndex: number) => update({ ...userDefaultValues, tokenIndex }),
    onMax,
    onAmountChange: (amount: Decimal | undefined) =>
      maybes([amount, max.data], decimalEqual) ? onMax() : update({ amount, isMax: false }),
  }
}
