import { useEffect, useMemo } from 'react'
import { useConnection } from 'wagmi'
import { getSlippageType } from '@/dex/components/PagePool/utils'
import { usePoolTokens } from '@/dex/features/pool/usePoolTokens'
import { usePoolContext } from '@/dex/features/pool-context'
import { usePoolIsSeed } from '@/dex/hooks/usePoolIsSeed'
import type { PoolFormContext } from '@/dex/mutations/usePoolMutation'
import { hasWrapped } from '@/dex/pool.utils'
import { useDepositPriceImpact } from '@/dex/queries/deposit/deposit-bonus.query'
import { useDepositExpectedLp } from '@/dex/queries/deposit/deposit-expected.query'
import { useSeedAmounts } from '@/dex/queries/deposit/deposit-seed-amounts.query'
import { usePoolCurrencyReserves } from '@/dex/queries/pool-currency-reserves.query'
import { isLoading, useWallet } from '@evm-ui/features/connect-wallet'
import { fromEntries } from '@primitives/objects.utils'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { type FormValues, useFormValues } from '@ui/features/forms/useFormValues'
import {
  getPoolAmounts,
  getPoolDefaultValues,
  poolAmountField,
  type PoolDepositComputed,
  type PoolDepositValues,
  poolMaxAmountField,
} from '@ui/features/pool-forms/pool-form.utils'
import { mapQuery, q, type QueryProp } from '@ui/features/queries/util'
import { useUserProfileStore } from '@ui/features/user-profile/store'
import { shouldBlockTransaction } from '@ui/lib/price-impact.util'
import { useDepositMutation } from '../deposit.mutation'
import { depositFormValidationSuite } from '../deposit.validation'
import type { UserDepositParams } from '../types'
import { useDepositMaxAmounts } from './useDepositMaxAmounts'

const getDepositDefaults = (tokenCount: number, isWrapped: boolean) => ({
  ...getPoolDefaultValues(tokenCount),
  isWrapped,
})

/** When seeding the pool, applies the returned amounts to the form based on the 1st value. */
function useForceSeedAmounts(
  params: UserDepositParams,
  { data: isSeed }: QueryProp<boolean>,
  { update }: Pick<FormValues<PoolDepositValues>, 'update'>,
) {
  const { data: amounts, isLoading } = useSeedAmounts(params, isSeed === true && !!Number(params.amounts?.[0]))
  useEffect(() => {
    if (isSeed && amounts)
      update(fromEntries(amounts.map((amount, index) => [poolAmountField(index), amount])), { mode: 'automatic' })
  }, [update, isSeed, amounts])
  return { isLoading }
}

export const useDepositForm = () => {
  const {
    chainId,
    poolAddress,
    pool: poolQuery,
    isWrapped: initialWrapped,
    setIsWrapped,
    blockchainId,
    api,
  } = usePoolContext()
  const { data: pool, isLoading: isPoolLoading } = poolQuery
  const { address: userAddress } = useConnection()
  const nativeToken = api?.getNetworkConstants().NATIVE_TOKEN
  const initialTokenCount = (initialWrapped ? pool?.wrappedCoins : pool?.underlyingCoins)?.length ?? 0
  const userDefaultValues = useMemo(
    () => getDepositDefaults(initialTokenCount, initialWrapped),
    [initialTokenCount, initialWrapped],
  )
  const slippageType = getSlippageType(pool)
  const slippage = useUserProfileStore(state => state.maxSlippage[slippageType ?? 'stable'])
  const inputs = useFormValues<PoolDepositValues, PoolFormContext>({
    defaultValues: { ...userDefaultValues, isBalanced: false, tokenIndex: 0 },
    context: { chainId, poolAddress, userAddress, slippage },
  })
  const { update, reset, values } = inputs
  const { connect, connectState, wallet } = useWallet()

  const { isWrapped } = values
  const canDepositWrapped = hasWrapped(pool)

  const { tokens, tokenAddresses, tokenCount, decimals, balances } = usePoolTokens({
    chainId,
    blockchainId,
    pool,
    userAddress,
    isWrapped,
  })
  const reserves = usePoolCurrencyReserves(inputs.params)
  const isSeed = usePoolIsSeed(inputs.params)

  useEffect(() => setIsWrapped(isWrapped), [isWrapped, setIsWrapped])

  useEffect(
    () => update({ ...getPoolDefaultValues(tokenCount), isBalanced: false, tokenIndex: 0 }, { mode: 'automatic' }),
    [isWrapped, tokenCount, update],
  )

  useEffect(() => {
    if (isSeed.data && canDepositWrapped) update({ isWrapped: true }, { mode: 'automatic' })
  }, [canDepositWrapped, update, isSeed.data])

  const queryParams = { ...inputs.params, decimals, amounts: getPoolAmounts(inputs.params, tokenCount) }
  const expectedLp = q(useDepositExpectedLp(queryParams))
  const priceImpact = useDepositPriceImpact(queryParams, isSeed.data === false)
  const seedAmounts = useForceSeedAmounts(queryParams, isSeed, inputs)
  const maxAmounts = useDepositMaxAmounts({ params: queryParams, tokenAddresses, balances, nativeToken })

  const {
    onSubmit,
    isPending,
    error: depositError,
  } = useDepositMutation({ context: inputs.context, tokenCount, onReset: () => reset(userDefaultValues) })

  const isDerivingSeedAmounts = isSeed.data === true && seedAmounts.isLoading
  const form = useFormValidation<PoolDepositValues, PoolFormContext, PoolDepositComputed>({
    inputs,
    validation: depositFormValidationSuite(slippage),
    computed: {
      decimals: mapQuery(poolQuery, () => decimals),
      expectedLp,
      isSeed,
      ...fromEntries(maxAmounts.map((max, index) => [poolMaxAmountField(index), max])),
    },
    isSubmitting: isPending,
    disabled: pool == null || isDerivingSeedAmounts || shouldBlockTransaction(priceImpact, isSeed.data === false),
  })

  return {
    form,
    slippageType,
    params: queryParams,
    expectedLp,
    priceImpact,
    reserves: mapQuery(reserves, reserves => reserves.tokens.map(t => t.balance)),
    isSeed,
    decimals: mapQuery(poolQuery, () => decimals),
    canDepositWrapped,
    // Seed deposit derives amounts from the first.
    inputsDisabled: isPending || (isSeed.data !== false && ('first-only' as const)),
    tokens,
    maxAmounts,
    wallet: { connect, isConnected: !!wallet, isConnecting: isLoading(connectState) },
    userAddress,
    onSubmit: form.handleSubmit(onSubmit),
    isPending,
    isLoading: isPoolLoading || form.isLoading || priceImpact.isLoading || isDerivingSeedAmounts,
    error: depositError ?? form.error,
  }
}
