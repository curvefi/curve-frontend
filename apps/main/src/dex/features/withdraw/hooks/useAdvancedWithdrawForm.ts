import { useEffect } from 'react'
import { useConnection } from 'wagmi'
import { useShallow } from 'zustand/react/shallow'
import { usePoolTokens } from '@/dex/features/pool/usePoolTokens'
import { usePoolContext } from '@/dex/features/pool-context'
import { getPoolDepositTokenAddresses, usePoolTokenDepositBalances } from '@/dex/hooks/usePoolTokenDepositBalances'
import { hasWrapped } from '@/dex/pool.utils'
import { usePoolCurrencyReserves } from '@/dex/queries/pool-currency-reserves.query'
import { usePoolParameters } from '@/dex/queries/pool-parameters.query'
import { useWithdrawPriceImpact } from '@/dex/queries/withdraw/withdraw-bonus.query'
import { useWithdrawExpectedLp } from '@/dex/queries/withdraw/withdraw-expected.query'
import { isLoading, useWallet } from '@evm-ui/features/connect-wallet'
import type { Decimal } from '@primitives/decimal.utils'
import { fromEntries, range } from '@primitives/objects.utils'
import { useFormSync } from '@ui/features/forms'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { getPoolDefaultValues, poolAmountField, poolMaxAmountField } from '@ui/features/pool-forms/pool-form.utils'
import { createBalancedWithdraw } from '@ui/features/pool-forms/withdraw/createBalancedWithdraw'
import {
  getAdvancedWithdrawParams,
  type AdvancedWithdrawValues,
  type AdvancedWithdrawComputed,
} from '@ui/features/pool-forms/withdraw/withdraw-form.utils'
import { combineQueries } from '@ui/features/queries/combine'
import { DISABLED_Q, mapQuery, q } from '@ui/features/queries/util'
import { decimalSum } from '@ui/lib/decimal'
import { shouldBlockTransaction } from '@ui/lib/price-impact.util'
import type { WithdrawQuoteParams } from '../types'
import { useUnstakeAndWithdrawMutation } from '../withdraw.mutation'
import { advancedWithdrawFormValidationSuite } from '../withdraw.validation'

export const useAdvancedWithdrawForm = ({ maxSlippage }: { maxSlippage: Decimal }) => {
  const {
    chainId,
    poolAddress,
    pool: poolQuery,
    isWrapped: initialWrapped,
    setIsWrapped,
    blockchainId,
  } = usePoolContext()
  const { address: userAddress } = useConnection()
  const { connect, connectState, wallet } = useWallet()

  const { data: pool } = poolQuery
  const initialTokenCount = (initialWrapped ? pool?.wrappedCoins : pool?.underlyingCoins)?.length ?? 0
  const userDefaultValues = useShallow((tokenCount: number) => ({
    ...getPoolDefaultValues(tokenCount),
    lpAmount: undefined,
    isBalanced: true,
    withdrawOnly: false,
  }))(initialTokenCount)
  const context = { chainId, poolAddress, userAddress }
  const inputs = useFormValues<Required<AdvancedWithdrawValues>, typeof context>({
    defaultValues: { ...userDefaultValues, isWrapped: initialWrapped, slippage: maxSlippage },
    context,
  })
  const { update, reset, values } = inputs
  const { isWrapped } = values
  const { tokens, tokenCount, decimals } = usePoolTokens({ chainId, blockchainId, pool, userAddress, isWrapped })
  const { hasGauge, lpTokenBalance, gaugeTokenBalance } = usePoolTokenDepositBalances({
    chainId,
    userAddress,
    ...getPoolDepositTokenAddresses(pool),
  })
  const unstake = hasGauge && !values.withdrawOnly
  const lpBalance = unstake ? combineQueries([lpTokenBalance, gaugeTokenBalance], decimalSum) : lpTokenBalance
  const reserves = mapQuery(usePoolCurrencyReserves(inputs.params), data => data.tokens.map(token => token.balance))
  const supply = mapQuery(usePoolParameters(inputs.params), data => data.lpTokenSupply as Decimal)

  const params: WithdrawQuoteParams = getAdvancedWithdrawParams({
    ...inputs.params,
    decimals,
    maxLpAmount: lpBalance.data,
  })
  const expectedLp = q(useWithdrawExpectedLp(params))
  const priceImpact = useWithdrawPriceImpact(params)

  // Apply the resolved pool's default without replacing a user's slippage choice.
  useFormSync(inputs, { slippage: maxSlippage }, pool != null && !inputs.isTouched('slippage'))

  useEffect(() => setIsWrapped(isWrapped), [isWrapped, setIsWrapped])

  useEffect(() => reset(userDefaultValues), [reset, userDefaultValues, isWrapped, chainId, poolAddress, userAddress])

  const { onSubmit, isPending, error, unstakeAmount } = useUnstakeAndWithdrawMutation({
    params,
    unstake,
    expectedLp: expectedLp.data,
    walletBalance: lpTokenBalance.data,
    onReset: () => reset(userDefaultValues),
  })

  const { canBalance, lpAmountUsd, getUpdatesFromLpAmount, getUpdatesFromTokenAmount } = createBalancedWithdraw({
    lpAmount: values.lpAmount,
    decimals,
    tokens,
    tokenCount,
    reserves,
    supply,
  })

  const form = useFormValidation<Required<AdvancedWithdrawValues>, typeof context, AdvancedWithdrawComputed>({
    inputs,
    validation: advancedWithdrawFormValidationSuite,
    computed: {
      decimals: mapQuery(poolQuery, () => decimals),
      maxLpAmount: lpBalance,
      expectedLp,
      supply,
      seedLock: DISABLED_Q,
      ...fromEntries(
        range(tokenCount).map(index => [poolMaxAmountField(index), mapQuery(reserves, amounts => amounts[index])]),
      ),
    },
    isSubmitting: isPending,
    disabled: pool == null || (values.isBalanced && !canBalance) || shouldBlockTransaction(priceImpact),
  })

  return {
    form,
    params,
    tokens,
    lpBalance,
    maxLpAmount: lpBalance,
    expectedLp,
    priceImpact,
    unstakeAmount,
    canUnstake: hasGauge,
    canBalance,
    lpAmountUsd: lpAmountUsd.data,
    canWithdrawWrapped: !!hasWrapped(pool),
    canWithdrawUnbalanced: pool?.isCrypto === false,
    wallet: { connect, isConnected: !!wallet, isConnecting: isLoading(connectState) },
    userAddress,
    onLpChange: (lpAmount: Decimal | undefined) => update(getUpdatesFromLpAmount(lpAmount)),
    onBalancedChange: (isBalanced: boolean) =>
      update({ ...(isBalanced && getUpdatesFromLpAmount(values.lpAmount)), isBalanced }, { mode: 'immediate' }),
    onTokenChange: (index: number, amount: Decimal | undefined) =>
      update({ ...(values.isBalanced && getUpdatesFromTokenAmount(index, amount)), [poolAmountField(index)]: amount }),
    onSubmit: form.handleSubmit(onSubmit),
    isPending,
    isLoading: form.isLoading || priceImpact.isLoading,
    error: error ?? form.error,
  }
}
