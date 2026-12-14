import { useEffect } from 'react'
import { asAddress } from '@/stellar/features/connect-wallet/address'
import { useWallet } from '@/stellar/features/connect-wallet/useWallet'
import { usePoolTokens } from '@/stellar/features/pool/usePoolTokens'
import { STELLAR_DEFAULT_SLIPPAGE } from '@/stellar/lib/pool.constants'
import { useWithdrawMutation } from '@/stellar/mutations/withdraw.mutation'
import { usePoolConfig } from '@/stellar/queries/pool/pool-config.query'
import { usePoolSnapshot } from '@/stellar/queries/pool/pool-snapshot.query'
import type { PoolQuery } from '@/stellar/queries/query-types'
import { useTokenBalance } from '@/stellar/queries/token/token-balance.query'
import { oneCoinWithdrawFormValidationSuite } from '@/stellar/queries/validation/withdraw.validation'
import { useWithdrawMaxAmount } from '@/stellar/queries/withdraw/withdraw-max-amounts.query'
import { useWithdrawOneCoinQuote } from '@/stellar/queries/withdraw/withdraw-one-coin-quote.query'
import type { Decimal } from '@primitives/decimal.utils'
import { maybes } from '@primitives/objects.utils'
import { useFormSync } from '@ui/features/forms'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { LP_TOKEN_DECIMALS } from '@ui/features/pool-forms/pool-form.utils'
import { useWithdrawQuoteQueries } from '@ui/features/pool-forms/withdraw/useWithdrawQuoteQueries'
import {
  oneCoinWithdrawDefaultValues as userDefaultValues,
  getOneCoinWithdrawParams,
  type OneCoinWithdrawValues,
  type OneCoinWithdrawComputed,
} from '@ui/features/pool-forms/withdraw/withdraw-form.utils'
import { combineQueries } from '@ui/features/queries/combine'
import { mapQuery, q } from '@ui/features/queries/util'
import { decimalEqual } from '@ui/lib/decimal'
import { shouldBlockTransaction } from '@ui/lib/price-impact.util'
import type { WithdrawFormContext } from './types'
import { useWithdrawPriceImpact } from './useWithdrawPriceImpact'

export function useOneCoinWithdrawForm(poolParams: PoolQuery) {
  const { network, pool } = poolParams
  const { address: account, connect, isConnected, isConnecting } = useWallet()
  const config = usePoolConfig(poolParams)
  const snapshot = usePoolSnapshot(poolParams)
  const supply = mapQuery(snapshot, snapshot => snapshot.lp_supply)
  const reserves = mapQuery(snapshot, snapshot => snapshot.active_balances)
  const tokenAddresses = mapQuery(config, config => config.tokens)
  const { tokens, decimals } = usePoolTokens({ ...poolParams, account, tokenAddresses }) ?? {}
  const lpBalance = q(useTokenBalance({ network, token: pool, account, decimals: LP_TOKEN_DECIMALS }))
  const inputs = useFormValues<OneCoinWithdrawValues, WithdrawFormContext>({
    defaultValues: { ...userDefaultValues, isWrapped: false, tokenIndex: 0, slippage: STELLAR_DEFAULT_SLIPPAGE },
    context: { network, pool, account },
  })
  const { values, reset, update, isDebouncing } = inputs
  const index = values.tokenIndex
  const { max, expectedLp, quotedAmount, minimumReceived, priceImpact } = useWithdrawQuoteQueries({
    poolParams: { ...poolParams, account },
    values: { ...values, supply: supply.data },
    debounced: inputs.params,
    isDebouncing,
    decimals,
    lpBalance,
    useWithdrawMaxAmount,
    useWithdrawOneCoinQuote,
    useWithdrawPriceImpact,
  })

  useEffect(() => reset(userDefaultValues), [reset, network, pool, account])

  const { onSubmit, isPending, error } = useWithdrawMutation({
    ...poolParams,
    account,
    tokens: tokenAddresses.data,
    expectedLp: expectedLp.data,
    onReset: () => reset(userDefaultValues),
  })
  const form = useFormValidation<OneCoinWithdrawValues, WithdrawFormContext, OneCoinWithdrawComputed>({
    inputs,
    validation: oneCoinWithdrawFormValidationSuite,
    computed: {
      decimals: combineQueries([config, ...(decimals ?? [])], (_, ...decimals) => decimals),
      supply,
      seedLock: mapQuery(config, config => config.seedLock),
      maxLpAmount: lpBalance,
      poolReserve: mapQuery(reserves, reserves => reserves[index]),
      expectedLp,
      quotedAmount,
    },
    isSubmitting: isPending,
    disabled: shouldBlockTransaction(priceImpact),
  })
  useFormSync(form, { amount: max.data }, values.isMax)
  const onMax = () => update({ amount: max.data, isMax: true })
  return {
    form,
    tokens,
    index,
    max,
    params: getOneCoinWithdrawParams(form.params),
    network,
    minimumReceived,
    expectedLp,
    lpBalance,
    priceImpact,
    hasStaked: false,
    toSymbol: tokens?.[index]?.data?.symbol,
    isPending,
    inputDisabled: isPending || !tokens?.[index]?.data || !supply.data || !+supply.data,
    isLoading: form.isLoading || config.isLoading || priceImpact.isLoading,
    wallet: { connect, isConnected, isConnecting },
    userAddress: asAddress(account),
    error: error ?? form.error,
    onSubmit: form.handleSubmit(onSubmit),
    onSlippageChange: (slippage: Decimal) => update({ slippage }, { mode: 'immediate' }),
    onCoinChange: (tokenIndex: number) => reset({ ...userDefaultValues, tokenIndex }),
    onMax,
    onAmountChange: (amount: Decimal | undefined) =>
      maybes([amount, max.data], decimalEqual) ? onMax() : update({ amount, isMax: false }),
  }
}
