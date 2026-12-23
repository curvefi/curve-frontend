import { useEffect } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { asAddress } from '@/stellar/features/connect-wallet/address'
import { useWallet } from '@/stellar/features/connect-wallet/useWallet'
import { usePoolTokens } from '@/stellar/features/pool/usePoolTokens'
import { useWithdrawPriceImpact } from '@/stellar/features/withdraw/useWithdrawPriceImpact'
import { getMaxWithdrawLp } from '@/stellar/lib/amounts'
import { STELLAR_CAN_WITHDRAW_UNBALANCED, STELLAR_DEFAULT_SLIPPAGE } from '@/stellar/lib/pool.constants'
import { useWithdrawMutation } from '@/stellar/mutations/withdraw.mutation'
import { usePoolConfig } from '@/stellar/queries/pool/pool-config.query'
import { usePoolSnapshot } from '@/stellar/queries/pool/pool-snapshot.query'
import type { PoolQuery } from '@/stellar/queries/query-types'
import { useTokenBalance } from '@/stellar/queries/token/token-balance.query'
import { advancedWithdrawFormValidationSuite } from '@/stellar/queries/validation/withdraw.validation'
import { useWithdrawExpectedLp } from '@/stellar/queries/withdraw/withdraw-lp.query'
import type { Decimal } from '@primitives/decimal.utils'
import { fromEntries, maybe, range } from '@primitives/objects.utils'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import {
  getPoolDefaultValues,
  LP_TOKEN_DECIMALS,
  poolMaxAmountField,
  poolAmountField,
} from '@ui/features/pool-forms/pool-form.utils'
import { createBalancedWithdraw } from '@ui/features/pool-forms/withdraw/createBalancedWithdraw'
import {
  getAdvancedWithdrawParams,
  type AdvancedWithdrawValues,
  type AdvancedWithdrawComputed,
} from '@ui/features/pool-forms/withdraw/withdraw-form.utils'
import { combineQueries } from '@ui/features/queries/combine'
import { mapQuery, q } from '@ui/features/queries/util'
import { shouldBlockTransaction } from '@ui/lib/price-impact.util'
import type { WithdrawFormContext, WithdrawQuoteParams } from './types'

export function useAdvancedWithdrawForm(poolParams: PoolQuery) {
  const { network, pool } = poolParams
  const { address: account, connect, isConnected, isConnecting } = useWallet()
  const config = usePoolConfig(poolParams)
  const snapshot = usePoolSnapshot(poolParams)
  const supply = mapQuery(snapshot, snapshot => snapshot.lp_supply)
  const reserves = mapQuery(snapshot, snapshot => snapshot.active_balances)
  const tokenAddresses = mapQuery(config, config => config.tokens)
  const tokenCount = tokenAddresses.data?.length

  const { tokens, poolDecimals: decimals } = usePoolTokens({ ...poolParams, account, tokenAddresses })
  const lpBalance = useTokenBalance({ network, token: pool, account, decimals: LP_TOKEN_DECIMALS })
  const seedLock = mapQuery(config, config => config.seedLock)
  const maxLpAmount = combineQueries([supply, seedLock, lpBalance], getMaxWithdrawLp)
  const userDefaultValues = useShallow((tokenCount: number | undefined) => ({
    ...maybe(tokenCount, getPoolDefaultValues),
    lpAmount: undefined,
    isBalanced: true,
  }))(tokenCount)
  const inputs = useFormValues<AdvancedWithdrawValues, WithdrawFormContext>({
    defaultValues: { ...userDefaultValues, isWrapped: false, slippage: STELLAR_DEFAULT_SLIPPAGE },
    context: { network, pool, account },
  })
  const { update, reset, values } = inputs
  const params: WithdrawQuoteParams = getAdvancedWithdrawParams({
    ...inputs.params,
    decimals: decimals.data,
    supply: supply.data,
    seedLock: seedLock.data,
    maxLpAmount: maxLpAmount.data,
    ...fromEntries(range(tokenCount ?? 0).map(index => [poolMaxAmountField(index), reserves.data?.[index]])),
  })
  const expectedLp = useWithdrawExpectedLp(params)
  const priceImpact = useWithdrawPriceImpact(params, expectedLp)

  useEffect(() => reset(userDefaultValues), [reset, userDefaultValues, network, pool, account])

  const { onSubmit, isPending, error } = useWithdrawMutation({
    ...poolParams,
    account,
    tokens: tokenAddresses.data,
    expectedLp: expectedLp.data,
    onReset: () => reset(userDefaultValues),
  })

  const form = useFormValidation<AdvancedWithdrawValues, WithdrawFormContext, AdvancedWithdrawComputed>({
    inputs,
    validation: advancedWithdrawFormValidationSuite,
    computed: {
      decimals,
      supply,
      seedLock,
      maxLpAmount,
      ...fromEntries(
        range(tokenCount ?? 0).map(index => [
          poolMaxAmountField(index),
          mapQuery(reserves, reserves => reserves[index]),
        ]),
      ),
      expectedLp,
    },
    isSubmitting: isPending,
    disabled: shouldBlockTransaction(priceImpact),
  })

  const { canBalance, lpAmountUsd, getUpdatesFromLpAmount, getUpdatesFromTokenAmount } = createBalancedWithdraw({
    lpAmount: values.lpAmount,
    decimals: decimals.data,
    tokens,
    tokenCount,
    reserves,
    supply,
  })

  return {
    canBalance,
    lpAmountUsd: lpAmountUsd.data,
    onLpChange: (lpAmount: Decimal | undefined) => update(getUpdatesFromLpAmount(lpAmount)),
    onBalancedChange: (isBalanced: boolean) =>
      update({ ...(isBalanced && getUpdatesFromLpAmount(values.lpAmount)), isBalanced }, { mode: 'immediate' }),
    onTokenChange: (index: number, amount: Decimal | undefined) =>
      update({ ...(values.isBalanced && getUpdatesFromTokenAmount(index, amount)), [poolAmountField(index)]: amount }),
    form,
    expectedLp,
    priceImpact,
    hasStaked: false,
    params: getAdvancedWithdrawParams(form.params),
    lpBalance: q(lpBalance),
    maxLpAmount,
    onSubmit: form.handleSubmit(onSubmit),
    isPending,
    isDisabled: form.isDisabled,
    isLoading: form.isLoading || config.isLoading || priceImpact.isLoading,
    wallet: { connect, isConnected, isConnecting },
    userAddress: asAddress(account),
    error: error ?? form.error,
    formErrors: form.formState.visibleErrors,
    onSlippageChange: (newSlippage: Decimal) => update({ slippage: newSlippage }, { mode: 'immediate' }),
    tokens,
    canWithdrawWrapped: false,
    canWithdrawUnbalanced: STELLAR_CAN_WITHDRAW_UNBALANCED,
  }
}
