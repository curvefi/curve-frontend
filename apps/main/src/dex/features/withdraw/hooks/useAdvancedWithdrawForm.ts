import { useEffect, useMemo } from 'react'
import { useConnection } from 'wagmi'
import { useShallow } from 'zustand/react/shallow'
import { getSlippageType } from '@/dex/components/PagePool/utils'
import { usePoolTokens } from '@/dex/features/pool/usePoolTokens'
import { usePoolContext } from '@/dex/features/pool-context'
import { getPoolDepositTokenAddresses, usePoolTokenDepositBalances } from '@/dex/hooks/usePoolTokenDepositBalances'
import type { PoolFormContext } from '@/dex/mutations/usePoolMutation'
import { hasWrapped } from '@/dex/pool.utils'
import { usePoolCurrencyReserves } from '@/dex/queries/pool-currency-reserves.query'
import { usePoolParameters } from '@/dex/queries/pool-parameters.query'
import { useWithdrawPriceImpact } from '@/dex/queries/withdraw/withdraw-bonus.query'
import { useWithdrawExpectedLp } from '@/dex/queries/withdraw/withdraw-expected.query'
import { isLoading, useWallet } from '@evm-ui/features/connect-wallet'
import type { Decimal } from '@primitives/decimal.utils'
import { fromEntries, range } from '@primitives/objects.utils'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { getPoolDefaultValues, poolAmountField, poolMaxAmountField } from '@ui/features/pool-forms/pool-form.utils'
import { createBalancedWithdraw } from '@ui/features/pool-forms/withdraw/createBalancedWithdraw'
import {
  getAdvancedWithdrawParams,
  type AdvancedWithdrawComputed,
  type AdvancedWithdrawValues,
} from '@ui/features/pool-forms/withdraw/withdraw-form.utils'
import { DISABLED_Q, mapQuery, q } from '@ui/features/queries/util'
import { useUserProfileStore } from '@ui/features/user-profile/store'
import { shouldBlockTransaction } from '@ui/lib/price-impact.util'
import type { WithdrawQuoteParams } from '../types'
import { useWithdrawMutation } from '../withdraw.mutation'
import { advancedWithdrawFormValidationSuite } from '../withdraw.validation'

export const useAdvancedWithdrawForm = () => {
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
  }))(initialTokenCount)
  const slippageType = getSlippageType(pool)
  const slippage = useUserProfileStore(state => state.maxSlippage[slippageType ?? 'stable'])
  const inputs = useFormValues<Required<AdvancedWithdrawValues>, PoolFormContext>({
    defaultValues: { ...userDefaultValues, isWrapped: initialWrapped },
    context: { chainId, poolAddress, userAddress, slippage },
  })
  const { update, reset, values } = inputs
  const { isWrapped } = values
  const { tokens, tokenCount, decimals } = usePoolTokens({ chainId, blockchainId, pool, userAddress, isWrapped })
  const { lpTokenBalance, gaugeTokenBalance } = usePoolTokenDepositBalances({
    chainId,
    userAddress,
    ...getPoolDepositTokenAddresses(pool),
  })
  const reserves = mapQuery(usePoolCurrencyReserves(inputs.params), data => data.tokens.map(token => token.balance))
  const supply = mapQuery(usePoolParameters(inputs.params), data => data.lpTokenSupply as Decimal)

  const params: WithdrawQuoteParams = getAdvancedWithdrawParams({
    ...inputs.params,
    decimals,
    maxLpAmount: lpTokenBalance.data,
  })
  const expectedLp = q(useWithdrawExpectedLp(params))
  const priceImpact = useWithdrawPriceImpact(params)

  useEffect(() => setIsWrapped(isWrapped), [isWrapped, setIsWrapped])

  useEffect(() => reset(userDefaultValues), [reset, userDefaultValues, isWrapped, chainId, poolAddress, userAddress])

  const { onSubmit, isPending, error } = useWithdrawMutation({
    context: inputs.context,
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

  const form = useFormValidation<Required<AdvancedWithdrawValues>, PoolFormContext, AdvancedWithdrawComputed>({
    inputs,
    validation: useMemo(() => advancedWithdrawFormValidationSuite(slippage), [slippage]), // useMemo needed due to calculated keys
    computed: {
      decimals: mapQuery(poolQuery, () => decimals),
      maxLpAmount: lpTokenBalance,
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
    slippageType,
    params,
    tokens,
    lpBalance: lpTokenBalance,
    maxLpAmount: lpTokenBalance,
    expectedLp,
    priceImpact,
    hasStaked: Number(gaugeTokenBalance.data) > 0,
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
